import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { KeycloakAuthService } from '../../core/auth/keycloak-auth.service';

/**
 * SCR-01: Single public Login Screen.
 * Enforces Keycloak OIDC PKCE + SAML 2.0 SSO with zero local password forms.
 */
@Component({
  selector: 'app-login-screen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-surface flex flex-col items-center justify-center px-4 py-12">
      <section class="hrms-card w-full max-w-md space-y-8">
        <header class="text-center space-y-2">
          <div
            class="mx-auto h-12 w-12 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-lg tracking-tight shadow-sm"
            aria-hidden="true"
          >
            HR
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Enterprise HRMS Portal
          </h1>
          <p class="text-sm text-slate-600">
            Unified Workforce, Payroll &amp; Compliance Platform
          </p>
        </header>

        @if (errorMessage()) {
          <div
            role="alert"
            class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {{ errorMessage() }}
          </div>
        }

        <div class="space-y-4">
          <button
            type="button"
            class="hrms-btn-primary w-full py-2.5 text-sm"
            [disabled]="isRedirecting()"
            (click)="onSignInWithSso()"
          >
            @if (isRedirecting()) {
              <span>Redirecting to Corporate SSO...</span>
            } @else {
              <span>Sign in with SSO</span>
            }
          </button>

          <p class="text-center text-xs text-slate-500">
            Protected by Keycloak OIDC (PKCE) &amp; Corporate SAML 2.0 Federation
          </p>
        </div>

        <footer class="border-t border-slate-200 pt-4 text-center text-xs text-slate-500 space-y-1">
          <p>DPDP Act &amp; OWASP ASVS Level 2 Compliant Session</p>
          <p class="font-mono text-[11px] text-slate-400">
            15-minute idle timeout enforced
          </p>
        </footer>
      </section>
    </main>
  `,
})
export class LoginScreenComponent {
  private readonly authService = inject(KeycloakAuthService);

  readonly isRedirecting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  async onSignInWithSso(): Promise<void> {
    this.isRedirecting.set(true);
    this.errorMessage.set(null);

    try {
      await this.authService.loginWithSso();
    } catch (err) {
      this.isRedirecting.set(false);
      this.errorMessage.set(
        err instanceof Error ? err.message : 'Unable to initiate SSO login.'
      );
    }
  }
}
