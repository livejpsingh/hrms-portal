import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KeycloakAuthService } from '../../core/auth/keycloak-auth.service';
import { SessionTimeoutService } from '../../core/auth/session-timeout.service';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

/**
 * SCR-02: Employee & Manager Self-Service Dashboard (`/dashboard/user`).
 */
@Component({
  selector: 'app-user-dashboard-screen',
  standalone: true,
  imports: [HasRoleDirective, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
        <section class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article class="hrms-card space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-700">Employment Status</h2>
              <span class="hrms-badge-green">ACTIVE</span>
            </div>
            <p class="text-lg font-bold text-slate-900">
              {{ userStore.profile()?.designation ?? 'Employee' }}
            </p>
            <p class="text-xs text-slate-500">
              Department: {{ userStore.profile()?.department ?? '—' }}
            </p>
            <div class="pt-2">
              <a routerLink="/employees/directory" class="hrms-btn-secondary text-xs">
                View My Profile &amp; PAN
              </a>
            </div>
          </article>

          <article class="hrms-card space-y-2">
            <h2 class="text-sm font-semibold text-slate-700">Payslips &amp; Form 16</h2>
            <p class="text-sm text-slate-600">
              Download monthly payslips, tax regime declarations, and Form 16.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-11 · payroll-statutory-service</p>
            <div class="pt-2">
              <a routerLink="/payroll/my-payslips" class="hrms-btn-primary text-xs">
                Open My Payslips
              </a>
            </div>
          </article>

          <article class="hrms-card space-y-2">
            <h2 class="text-sm font-semibold text-slate-700">Onboarding Vault &amp; Timesheets</h2>
            <p class="text-sm text-slate-600">
              Access offer/joining/NDA documents, weekly client timesheets, and leave.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-08 / SCR-12</p>
            <div class="pt-2 flex flex-wrap gap-2">
              <a routerLink="/onboarding/documents" class="hrms-btn-secondary text-xs">
                Onboarding Docs
              </a>
              <a routerLink="/time/timesheets" class="hrms-btn-primary text-xs">
                Timesheets
              </a>
            </div>
          </article>
        </section>

        <section *appHasRole="['ROLE_MANAGER']" class="hrms-card space-y-3 border-l-4 border-l-primary">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Manager Team Overview</h2>
            <span class="hrms-badge-amber">APPROVALS PENDING</span>
          </div>
          <p class="text-sm text-slate-600">
            Review direct-report bench/billable allocations, leave requests, and client timesheets.
          </p>
          <div class="pt-1">
            <a routerLink="/time/timesheets" class="hrms-btn-primary text-xs">
              Review Team Timesheets
            </a>
          </div>
        </section>
    </div>
  `,
})
export class UserDashboardScreenComponent {
  readonly userStore = inject(UserProfileStore);
  private readonly authService = inject(KeycloakAuthService);
  private readonly sessionTimeout = inject(SessionTimeoutService);

  onLogout(): void {
    this.sessionTimeout.stop();
    this.userStore.clear();
    this.authService.logout(true);
  }
}
