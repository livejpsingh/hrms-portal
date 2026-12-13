import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { InjectionToken, computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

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
  token_type: string;
  scope?: string;
}

const PKCE_VERIFIER_KEY = 'hrms_pkce_verifier';
const PKCE_STATE_KEY = 'hrms_pkce_state';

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

  // Strictly in-memory token state — never persisted to Web Storage
  readonly #accessToken = signal<string | null>(null);
  readonly #refreshToken = signal<string | null>(null);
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

    this.setInMemoryToken(response.access_token, response.expires_in, response.refresh_token);
  }

  /**
   * Attempts silent token renewal (HRMS-304) using the in-memory refresh token
   * first, falling back to a hidden OIDC `prompt=none` iframe check.
   */
  async silentRefresh(): Promise<boolean> {
    if (this.refreshInFlight) {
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
  startDemoSession(): void {
    this.clearRefreshTimer();
    this.#isDemoSession.set(true);
    this.#accessToken.set('demo-in-memory-token');
    this.#refreshToken.set(null);
    this.#expiresAtMs.set(Date.now() + 8 * 60 * 60 * 1000);
  }

  /**
   * Clears in-memory token state and triggers Keycloak SSO logout.
   */
  logout(redirectToKeycloak = true): void {
    const wasDemo = this.#isDemoSession();
    this.clearRefreshTimer();
    this.#isDemoSession.set(false);
    this.#accessToken.set(null);
    this.#refreshToken.set(null);
    this.#expiresAtMs.set(0);
    sessionStorage.removeItem(PKCE_STATE_KEY);
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);

    if (redirectToKeycloak && !wasDemo) {
      const postLogoutRedirectUri = `${window.location.origin}${this.config.postLogoutPath}`;
      const params = new URLSearchParams({
        client_id: this.config.clientId,
        post_logout_redirect_uri: postLogoutRedirectUri,
      });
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
          response.refresh_token ?? refreshToken
        );
        return true;
      } catch {
        this.#refreshToken.set(null);
      }
    }

    return this.refreshViaHiddenIframe();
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

          this.setInMemoryToken(response.access_token, response.expires_in, response.refresh_token);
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
    refreshToken?: string
  ): void {
    // Apply a 15-second safety skew so expired tokens are never sent to the API Gateway
    const skewMs = 15_000;
    this.#accessToken.set(token);
    if (refreshToken) {
      this.#refreshToken.set(refreshToken);
    }
    this.#expiresAtMs.set(Date.now() + expiresInSeconds * 1000 - skewMs);
    this.scheduleSilentRefresh(expiresInSeconds);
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
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
}
