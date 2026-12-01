import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
  imports: [HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="h-9 w-9 rounded-lg bg-primary text-white flex items-center justify-center font-bold text-sm">
            HR
          </span>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">Employee Self-Service</h1>
            <p class="text-xs text-slate-500">
              {{ userStore.profile()?.employerEntityName ?? 'Enterprise HRMS' }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-4">
          @if (userStore.profile(); as user) {
            <div class="text-right hidden sm:block">
              <p class="text-sm font-medium text-slate-900">{{ user.fullName }}</p>
              <p class="hrms-mono-id">{{ user.employeeId }}</p>
            </div>
          }
          <button type="button" class="hrms-btn-secondary text-sm" (click)="onLogout()">
            Sign Out
          </button>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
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
          </article>

          <article class="hrms-card space-y-2">
            <h2 class="text-sm font-semibold text-slate-700">Payslips &amp; Form 16</h2>
            <p class="text-sm text-slate-600">
              Download monthly payslips, tax regime declarations, and Form 16.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-11 · payroll-statutory-service</p>
          </article>

          <article class="hrms-card space-y-2">
            <h2 class="text-sm font-semibold text-slate-700">Timesheets &amp; Leave</h2>
            <p class="text-sm text-slate-600">
              Submit weekly client timesheets, view shift roster, and request leave.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-12 · time-attendance-service</p>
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
        </section>
      </main>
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
