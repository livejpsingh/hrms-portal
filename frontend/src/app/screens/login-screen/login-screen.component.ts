import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { KeycloakAuthService } from '../../core/auth/keycloak-auth.service';
import { isQuickLoginEnabled } from '../../core/auth/quick-login.util';
import { SessionTimeoutService } from '../../core/auth/session-timeout.service';
import { HrmsRole, UserProfileStore } from '../../core/state/user-profile.store';

const QUICK_LOGIN_ROLES: { role: HrmsRole; label: string }[] = [
  { role: 'ROLE_EMPLOYEE', label: 'Employee' },
  { role: 'ROLE_MANAGER', label: 'Manager' },
  { role: 'ROLE_HR_OPS', label: 'HR Ops' },
  { role: 'ROLE_HR_RECRUITER', label: 'HR Recruiter' },
  { role: 'ROLE_HR_HEAD', label: 'HR Head' },
  { role: 'ROLE_VP_HEAD', label: 'VP Head' },
  { role: 'ROLE_FINANCE', label: 'Finance' },
  { role: 'ROLE_PAYROLL_ADMIN', label: 'Payroll Admin' },
  { role: 'ROLE_RISK_AUDITOR', label: 'Risk Auditor' },
  { role: 'ROLE_SUPER_ADMIN', label: 'Portal Admin' },
];

/**
 * SCR-01: Single public Login Screen.
 * Supports Keycloak OIDC PKCE + SAML 2.0 SSO and local prototype quick-login.
 */
@Component({
  selector: 'app-login-screen',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-surface flex flex-col items-center justify-center px-4 py-12">
      <section class="hrms-card w-full max-w-md space-y-6">
        <header class="text-center space-y-2">
          <div
            class="mx-auto h-12 w-12 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-lg tracking-tight shadow-sm"
            aria-hidden="true"
          >
            HR
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            HRMS Portal — Complete HR Solution
          </h1>
          <p class="text-sm text-slate-600">
            Employee, HR, Finance &amp; Admin Enterprise SSO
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

        <div class="space-y-3">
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

          @if (showQuickLogin) {
            <div class="pt-3 border-t border-slate-200 space-y-2">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center">
                Quick Login (Local Dev / UI Validation)
              </p>
              <div class="grid grid-cols-2 gap-2">
                @for (item of quickRoles; track item.role) {
                  <button
                    type="button"
                    class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#DBEAFE]/50 hover:border-[#1E3A8A]/40 text-xs font-medium text-slate-700 text-left transition-colors"
                    (click)="onQuickLogin(item.role)"
                  >
                    {{ item.label }}
                  </button>
                }
              </div>
            </div>
          }
        </div>
      </section>
    </main>
  `,
})
export class LoginScreenComponent {
  private readonly authService = inject(KeycloakAuthService);
  private readonly profileStore = inject(UserProfileStore);
  private readonly sessionTimeout = inject(SessionTimeoutService);
  private readonly router = inject(Router);

  readonly quickRoles = QUICK_LOGIN_ROLES;
  readonly showQuickLogin = isQuickLoginEnabled();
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

  onQuickLogin(role: HrmsRole): void {
    if (!isQuickLoginEnabled()) {
      this.errorMessage.set('Quick Login is only available on local loopback hosts.');
      return;
    }
    this.authService.startDemoSession(role);
    this.profileStore.loadDemoProfile(role);
    this.sessionTimeout.start();
    void this.router.navigateByUrl(this.profileStore.defaultDashboardRoute());
  }
}
