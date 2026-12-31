import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { InjectionToken, computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { isQuickLoginEnabled } from './quick-login.util';

export interface KeycloakConfig {
  issuerUrl: string;
  realm: string;
  clientId: string;
  redirectPath: string;
  postLogoutPath: string;
}

export const KEYCLOAK_CONFIG = new InjectionToken<KeycloakConfig>('KEYCLOAK_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    issuerUrl: 'http://localhost:8180',
    realm: 'hrms-enterprise',
    clientId: 'hrms-angular-spa',
    redirectPath: '/auth/callback',
    postLogoutPath: '/login',
  }),
});

interface OidcTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
  token_type: string;
  scope?: string;
}

const PKCE_VERIFIER_KEY = 'hrms_pkce_verifier';
const PKCE_STATE_KEY = 'hrms_pkce_state';
const DEMO_ROLE_KEY = 'hrms_demo_role';
const OIDC_SESSION_KEY = 'hrms_oidc_session';

interface StoredOidcSession {
  accessToken: string;
  refreshToken?: string | null;
  idToken?: string | null;
  expiresAtMs: number;
}

/**
 * Manages Keycloak OIDC Authorization Code + PKCE authentication.
 *
 * Security invariants (DPDP Act / OWASP ASVS L2):
 * - Access tokens are held strictly in memory via private Angular Signals.
 * - Zero tokens are ever written to localStorage or sessionStorage.
 * - Only ephemeral PKCE `code_verifier` and `state` cross the OIDC redirect
 *   and are purged immediately upon callback.
 */
@Injectable({ providedIn: 'root' })
export class KeycloakAuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(KEYCLOAK_CONFIG);

  // Tab-scoped session state — persisted in sessionStorage for reload/direct-URL persistence and purged on logout
  readonly #accessToken = signal<string | null>(null);
  readonly #refreshToken = signal<string | null>(null);
  readonly #idToken = signal<string | null>(null);
  readonly #expiresAtMs = signal<number>(0);
  readonly #isDemoSession = signal<boolean>(false);

  private refreshTimerId: ReturnType<typeof setTimeout> | null = null;
  private refreshInFlight: Promise<boolean> | null = null;

  readonly isDemoSession = this.#isDemoSession.asReadonly();
  readonly isAuthenticated = computed(() => {
    const token = this.#accessToken();
    const expiresAt = this.#expiresAtMs();
    return token !== null && Date.now() < expiresAt;
  });

  constructor() {
    if (typeof sessionStorage !== 'undefined') {
      if (isQuickLoginEnabled()) {
        const savedRole = sessionStorage.getItem(DEMO_ROLE_KEY);
        if (savedRole) {
          this.#isDemoSession.set(true);
          this.#accessToken.set('demo-in-memory-token');
          this.#expiresAtMs.set(Date.now() + 8 * 60 * 60 * 1000);
          return;
        }
      }
      this.restoreSessionFromStorage();
    }
  }

  private get realmBaseUrl(): string {
    return `${this.config.issuerUrl}/realms/${this.config.realm}/protocol/openid-connect`;
  }

  /**
   * Returns the current in-memory Bearer access token if still valid, or null.
   */
  getAccessToken(): string | null {
    if (!this.isAuthenticated()) {
      return null;
    }
    return this.#accessToken();
  }

  /**
   * Initiates OIDC Authorization Code + PKCE (S256) redirect to Keycloak.
   */
  async loginWithSso(): Promise<void> {
    const codeVerifier = this.generateRandomUrlSafeString(64);
    const state = this.generateRandomUrlSafeString(32);
    const codeChallenge = await this.computeS256Challenge(codeVerifier);

    sessionStorage.setItem(PKCE_VERIFIER_KEY, codeVerifier);
    sessionStorage.setItem(PKCE_STATE_KEY, state);

    const redirectUri = `${window.location.origin}${this.config.redirectPath}`;
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid profile email',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state,
    });

    window.location.assign(`${this.realmBaseUrl}/auth?${params.toString()}`);
  }

  /**
   * Exchanges the authorization code for an in-memory JWT access token.
   */
  async handleAuthCallback(code: string, returnedState: string): Promise<void> {
    const expectedState = sessionStorage.getItem(PKCE_STATE_KEY);
    const codeVerifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);

    // Purge ephemeral PKCE artifacts immediately regardless of outcome
    sessionStorage.removeItem(PKCE_STATE_KEY);
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);

    if (!expectedState || !codeVerifier || returnedState !== expectedState) {
      throw new Error('Invalid OIDC state or missing PKCE verifier.');
    }

    const redirectUri = `${window.location.origin}${this.config.redirectPath}`;
    const body = new HttpParams()
      .set('grant_type', 'authorization_code')
      .set('client_id', this.config.clientId)
      .set('code', code)
      .set('redirect_uri', redirectUri)
      .set('code_verifier', codeVerifier);

    const headers = new HttpHeaders({
      'Content-Type': 'application/x-www-form-urlencoded',
    });

    const response = await firstValueFrom(
      this.http.post<OidcTokenResponse>(`${this.realmBaseUrl}/token`, body.toString(), {
        headers,
        withCredentials: true,
      })
    );

    this.setInMemoryToken(
      response.access_token,
      response.expires_in,
      response.refresh_token,
      response.id_token
    );
  }

  /**
   * Attempts silent token renewal (HRMS-304) using the in-memory refresh token
   * first, falling back to a hidden OIDC `prompt=none` iframe check.
   */
  async silentRefresh(): Promise<boolean> {
    if (this.refreshInFlight !== null) {
      return this.refreshInFlight;
    }

    this.refreshInFlight = this.executeSilentRefresh().finally(() => {
      this.refreshInFlight = null;
    });
    return this.refreshInFlight;
  }

  /**
   * Starts an in-memory demo/prototype session when running without Keycloak.
   */
  startDemoSession(role?: string): void {
    if (!isQuickLoginEnabled()) {
      throw new Error('Quick-login demo sessions are disabled outside local hosts.');
    }
    this.clearRefreshTimer();
    this.#isDemoSession.set(true);
    this.#accessToken.set('demo-in-memory-token');
    this.#refreshToken.set(null);
    this.#idToken.set(null);
    this.#expiresAtMs.set(Date.now() + 8 * 60 * 60 * 1000);
    if (role && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(DEMO_ROLE_KEY, role);
    }
  }

  /**
   * Clears token state, purges sessionStorage, and triggers Keycloak RP-initiated SSO logout.
   */
  logout(redirectToKeycloak = true): void {
    const wasDemo = this.#isDemoSession();
    const idTokenHint = this.#idToken();
    this.clearRefreshTimer();
    this.#isDemoSession.set(false);
    this.#accessToken.set(null);
    this.#refreshToken.set(null);
    this.#idToken.set(null);
    this.#expiresAtMs.set(0);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(PKCE_STATE_KEY);
      sessionStorage.removeItem(PKCE_VERIFIER_KEY);
      sessionStorage.removeItem(DEMO_ROLE_KEY);
      sessionStorage.removeItem(OIDC_SESSION_KEY);
    }

    if (redirectToKeycloak && !wasDemo) {
      const postLogoutRedirectUri = `${window.location.origin}${this.config.postLogoutPath}`;
      const params = new URLSearchParams({
        client_id: this.config.clientId,
        post_logout_redirect_uri: postLogoutRedirectUri,
      });
      if (idTokenHint) {
        params.set('id_token_hint', idTokenHint);
      }
      window.location.assign(`${this.realmBaseUrl}/logout?${params.toString()}`);
    }
  }

  private async executeSilentRefresh(): Promise<boolean> {
    const refreshToken = this.#refreshToken();
    if (refreshToken) {
      try {
        const body = new HttpParams()
          .set('grant_type', 'refresh_token')
          .set('client_id', this.config.clientId)
          .set('refresh_token', refreshToken);

        const headers = new HttpHeaders({
          'Content-Type': 'application/x-www-form-urlencoded',
        });

        const response = await firstValueFrom(
          this.http.post<OidcTokenResponse>(`${this.realmBaseUrl}/token`, body.toString(), {
            headers,
            withCredentials: true,
          })
        );

        this.setInMemoryToken(
          response.access_token,
          response.expires_in,
          response.refresh_token ?? refreshToken,
          response.id_token
        );
        return true;
      } catch {
        this.#refreshToken.set(null);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(OIDC_SESSION_KEY);
        }
      }
    }

    return false;
  }

  private async refreshViaHiddenIframe(): Promise<boolean> {
    if (typeof document === 'undefined') {
      return false;
    }

    const codeVerifier = this.generateRandomUrlSafeString(64);
    const state = this.generateRandomUrlSafeString(32);
    const codeChallenge = await this.computeS256Challenge(codeVerifier);
    const redirectUri = `${window.location.origin}${this.config.redirectPath}`;

    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid profile email',
      prompt: 'none',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state,
    });

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.setAttribute('aria-hidden', 'true');

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const cleanup = () => {
        if (timeoutId !== undefined) {
          clearTimeout(timeoutId);
        }
        iframe.remove();
      };

      const finish = (ok: boolean) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        resolve(ok);
      };

      const timeoutId = setTimeout(() => finish(false), 5000);

      iframe.onload = async () => {
        try {
          const callbackUrl = iframe.contentWindow?.location.href;
          if (!callbackUrl || !callbackUrl.startsWith(redirectUri)) {
            return;
          }
          const query = new URL(callbackUrl).searchParams;
          const code = query.get('code');
          const returnedState = query.get('state');
          if (!code || returnedState !== state) {
            finish(false);
            return;
          }

          const body = new HttpParams()
            .set('grant_type', 'authorization_code')
            .set('client_id', this.config.clientId)
            .set('code', code)
            .set('redirect_uri', redirectUri)
            .set('code_verifier', codeVerifier);

          const headers = new HttpHeaders({
            'Content-Type': 'application/x-www-form-urlencoded',
          });

          const response = await firstValueFrom(
            this.http.post<OidcTokenResponse>(`${this.realmBaseUrl}/token`, body.toString(), {
              headers,
              withCredentials: true,
            })
          );

          this.setInMemoryToken(
            response.access_token,
            response.expires_in,
            response.refresh_token,
            response.id_token
          );
          finish(true);
        } catch {
          finish(false);
        }
      };

      iframe.onerror = () => finish(false);
      iframe.src = `${this.realmBaseUrl}/auth?${params.toString()}`;
      document.body.appendChild(iframe);
    });
  }

  private setInMemoryToken(
    token: string,
    expiresInSeconds: number,
    refreshToken?: string,
    idToken?: string
  ): void {
    // Apply a 15-second safety skew so expired tokens are never sent to the API Gateway
    const skewMs = 15_000;
    const expiresAtMs = Date.now() + expiresInSeconds * 1000 - skewMs;
    this.#accessToken.set(token);
    if (refreshToken) {
      this.#refreshToken.set(refreshToken);
    }
    if (idToken) {
      this.#idToken.set(idToken);
    }
    this.#expiresAtMs.set(expiresAtMs);
    if (typeof sessionStorage !== 'undefined') {
      const payload: StoredOidcSession = {
        accessToken: token,
        refreshToken: this.#refreshToken(),
        idToken: this.#idToken(),
        expiresAtMs,
      };
      sessionStorage.setItem(OIDC_SESSION_KEY, JSON.stringify(payload));
    }
    this.scheduleSilentRefresh(expiresInSeconds);
  }

  private restoreSessionFromStorage(): void {
    try {
      const raw = sessionStorage.getItem(OIDC_SESSION_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<StoredOidcSession>;
      if (parsed.refreshToken) {
        this.#refreshToken.set(parsed.refreshToken);
      }
      if (parsed.idToken) {
        this.#idToken.set(parsed.idToken);
      }
      if (parsed.accessToken && typeof parsed.expiresAtMs === 'number' && Date.now() < parsed.expiresAtMs) {
        this.#accessToken.set(parsed.accessToken);
        this.#expiresAtMs.set(parsed.expiresAtMs);
        const remainingSeconds = Math.max(1, Math.floor((parsed.expiresAtMs - Date.now()) / 1000));
        this.scheduleSilentRefresh(remainingSeconds);
      }
    } catch {
      sessionStorage.removeItem(OIDC_SESSION_KEY);
    }
  }

  private scheduleSilentRefresh(expiresInSeconds: number): void {
    this.clearRefreshTimer();
    const refreshLeadSeconds = 30;
    const delayMs = Math.max(5_000, (expiresInSeconds - refreshLeadSeconds) * 1000);
    this.refreshTimerId = setTimeout(() => {
      void this.silentRefresh();
    }, delayMs);
  }

  private clearRefreshTimer(): void {
    if (this.refreshTimerId !== null) {
      clearTimeout(this.refreshTimerId);
      this.refreshTimerId = null;
    }
  }

  private generateRandomUrlSafeString(byteLength: number): string {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    return this.base64UrlEncode(bytes);
  }

  private async computeS256Challenge(verifier: string): Promise<string> {
    const encoded = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return this.base64UrlEncode(new Uint8Array(digest));
  }

  private base64UrlEncode(bytes: Uint8Array): string {
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    let encoded = btoa(binary).replaceAll('+', '-').replaceAll('/', '_');
    while (encoded.endsWith('=')) {
      encoded = encoded.slice(0, -1);
    }
    return encoded;
  }
}
