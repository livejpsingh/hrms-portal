import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KeycloakAuthService } from '../../core/auth/keycloak-auth.service';
import { SessionTimeoutService } from '../../core/auth/session-timeout.service';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

/**
 * SCR-03: Admin, HR, Risk & Ops Command Dashboard (`/dashboard/admin`).
 */
@Component({
  selector: 'app-admin-dashboard-screen',
  standalone: true,
  imports: [HasRoleDirective, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="h-9 w-9 rounded-lg bg-primary text-white flex items-center justify-center font-bold text-sm">
            HR
          </span>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">HRMS Operations Command</h1>
            <p class="text-xs text-slate-500">
              Role-Based Enterprise Administration
            </p>
          </div>
        </div>

        <div class="flex items-center gap-4">
          @if (userStore.profile(); as user) {
            <div class="text-right hidden sm:block">
              <p class="text-sm font-medium text-slate-900">{{ user.fullName }}</p>
              <p class="hrms-mono-id">{{ user.rbacRoles.join(', ') }}</p>
            </div>
          }
          <button type="button" class="hrms-btn-secondary text-sm" (click)="onLogout()">
            Sign Out
          </button>
        </div>
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <section class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <article *appHasRole="['ROLE_HR_RECRUITER', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-900">Recruitment &amp; ATS</h2>
              <span class="hrms-badge-green">LIVE</span>
            </div>
            <p class="text-sm text-slate-600">
              Job requisitions, JD competency matrix, and candidate pre-onboarding triggers.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-04 / SCR-05</p>
            <div class="pt-2 flex flex-wrap gap-2">
              <a routerLink="/recruitment/jds" class="hrms-btn-primary text-xs">
                Open Requisitions
              </a>
              <a routerLink="/bgv/cases" class="hrms-btn-secondary text-xs">
                BGV Cases
              </a>
            </div>
          </article>

          <article *appHasRole="['ROLE_RISK_AUDITOR', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-900">Risk &amp; Maker-Checker</h2>
              <span class="hrms-badge-amber">4-EYES QUEUE</span>
            </div>
            <p class="text-sm text-slate-600">
              Pre-onboarding risk exceptions, JD match diff, and BGV Red/Amber sign-off.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-06 / SCR-07</p>
            <div class="pt-2 flex flex-wrap gap-2">
              <a routerLink="/risk-audit/queue" class="hrms-btn-primary text-xs">
                Risk Queue
              </a>
              <a routerLink="/bgv/cases" class="hrms-btn-secondary text-xs">
                BGV Cases
              </a>
            </div>
          </article>

          <article *appHasRole="['ROLE_HR_OPS', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-900">HR Ops &amp; Employee Master</h2>
              <span class="hrms-badge-green">ACTIVE</span>
            </div>
            <p class="text-sm text-slate-600">
              Offer/NDA e-Sign tracker, employee activation, and bench/project allocation.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-08 / SCR-09 / SCR-12</p>
            <div class="pt-2 flex flex-wrap gap-2">
              <a routerLink="/onboarding/documents" class="hrms-btn-primary text-xs">
                Onboarding Docs
              </a>
              <a routerLink="/employees/directory" class="hrms-btn-secondary text-xs">
                Employee Master
              </a>
              <a routerLink="/time/timesheets" class="hrms-btn-secondary text-xs">
                Timesheets
              </a>
            </div>
          </article>

          <article *appHasRole="['ROLE_PAYROLL_ADMIN', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-900">Payroll &amp; Statutory</h2>
              <span class="hrms-badge-amber">BATCH READY</span>
            </div>
            <p class="text-sm text-slate-600">
              Monthly payroll batch runner, EPFO ECR export, Form 16 bulk run, and FnF.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-10 / SCR-13</p>
            <div class="pt-2">
              <a routerLink="/payroll/console" class="hrms-btn-primary text-xs">
                Payroll Console
              </a>
            </div>
          </article>

          <article *appHasRole="['ROLE_RISK_AUDITOR', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-2">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-semibold text-slate-900">Cache &amp; Audit Console</h2>
              <span class="hrms-badge-red">RESTRICTED</span>
            </div>
            <p class="text-sm text-slate-600">
              Redis cache policy eviction and immutable compliance audit log viewer.
            </p>
            <p class="text-xs text-slate-400 font-mono">SCR-14 / SCR-15</p>
            <div class="pt-2">
              <a routerLink="/admin/ops" class="hrms-btn-primary text-xs">
                Cache &amp; Audit Ops
              </a>
            </div>
          </article>
        </section>
      </main>
    </div>
  `,
})
export class AdminDashboardScreenComponent {
  readonly userStore = inject(UserProfileStore);
  private readonly authService = inject(KeycloakAuthService);
  private readonly sessionTimeout = inject(SessionTimeoutService);

  onLogout(): void {
    this.sessionTimeout.stop();
    this.userStore.clear();
    this.authService.logout(true);
  }
}
