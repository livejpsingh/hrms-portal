import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NotificationStore } from '../../core/state/notification.store';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { HrmsApiService, OffboardingCaseItem } from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_OFFBOARDING_CASES: OffboardingCaseItem[] = [
  {
    caseId: 'OFF-401',
    employeeId: 'EMP-2041',
    employeeName: 'Arjun Mehta',
    lastWorkingDay: '2027-01-31',
    reason: 'Relocation',
    assetClearance: 'CLEARED',
    fnfStatus: 'PENDING_CHECKER',
    fnfAmount: 'INR 1,85,400',
  },
  {
    caseId: 'OFF-402',
    employeeId: 'EMP-3088',
    employeeName: 'Siddharth Verma',
    lastWorkingDay: '2027-02-15',
    reason: 'Higher Studies',
    assetClearance: 'PENDING',
    fnfStatus: 'PENDING_CHECKER',
    fnfAmount: 'INR 1,12,000',
  },
];

/**
 * SCR-13: Resignation, Asset Clearance & FnF Maker-Checker (`/offboarding/fnf`).
 */
@Component({
  selector: 'app-offboarding-fnf-screen',
  standalone: true,
  imports: [FormsModule, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-slate-500 font-mono">SCR-13 · employee-master &amp; payroll · 4-Eyes FnF Settlement</p>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </div>

      @if (errorMessage()) {
        <div class="hrms-card border-l-4 border-l-red-600 bg-red-50/40 py-3 px-4 text-sm text-[#B91C1C]">
          {{ errorMessage() }}
        </div>
      }
      @if (feedbackMessage()) {
        <div class="hrms-card border-l-4 border-l-green-600 py-3 px-4 text-sm text-slate-800">
          {{ feedbackMessage() }}
        </div>
      }

      <section class="hrms-card space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Submit Resignation &amp; Exit Request</h2>
        <form (ngSubmit)="onSubmitResignation()" class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Employee ID</label>
            <input
              [(ngModel)]="employeeId"
              name="employeeId"
              required
              [readonly]="!canViewAllCases()"
              [class.bg-slate-100]="!canViewAllCases()"
              [class.text-slate-600]="!canViewAllCases()"
              class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Employee Name</label>
            <input [(ngModel)]="employeeName" name="employeeName" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Last Working Day</label>
            <input type="date" [(ngModel)]="lastWorkingDay" name="lastWorkingDay" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Reason</label>
            <input [(ngModel)]="reason" name="reason" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div class="md:col-span-4 flex justify-end">
            <button type="submit" class="hrms-btn-primary text-xs" [disabled]="submitting()">
              {{ submitting() ? 'Submitting...' : 'Submit Resignation' }}
            </button>
          </div>
        </form>
      </section>

      <section class="hrms-card space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-slate-900">Asset Clearance &amp; FnF Settlement Queue</h2>
          <input
            *appHasRole="['ROLE_PAYROLL_ADMIN', 'ROLE_FINANCE', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN']"
            [(ngModel)]="checkerRemarks"
            name="checkerRemarks"
            placeholder="Checker remarks (for FnF decision)"
            class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs w-64"
          />
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="hrms-table-header">
              <tr>
                <th class="px-4 py-3">Case ID</th>
                <th class="px-4 py-3">Employee</th>
                <th class="px-4 py-3">LWD</th>
                <th class="px-4 py-3">Asset Clearance</th>
                <th class="px-4 py-3">FnF Amount</th>
                <th class="px-4 py-3">FnF Status</th>
                <th class="px-4 py-3 text-right">4-Eyes Checker</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 text-sm">
              @for (item of visibleCases(); track item.caseId) {
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-3 font-mono text-xs font-semibold text-[#1E3A8A]">{{ item.caseId }}</td>
                  <td class="px-4 py-3">
                    <div class="font-medium text-slate-900">{{ item.employeeName }}</div>
                    <div class="font-mono text-xs text-slate-500">{{ item.employeeId }}</div>
                  </td>
                  <td class="px-4 py-3 font-mono text-xs">{{ item.lastWorkingDay }}</td>
                  <td class="px-4 py-3">
                    <span [class]="item.assetClearance === 'CLEARED' ? 'hrms-badge-green' : 'hrms-badge-amber'">
                      {{ item.assetClearance }}
                    </span>
                  </td>
                  <td class="px-4 py-3 font-mono text-xs font-semibold">{{ item.fnfAmount }}</td>
                  <td class="px-4 py-3">
                    <span [class]="item.fnfStatus === 'APPROVED' ? 'hrms-badge-green' : item.fnfStatus === 'HOLD' ? 'hrms-badge-red' : 'hrms-badge-amber'">
                      {{ item.fnfStatus }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div *appHasRole="['ROLE_PAYROLL_ADMIN', 'ROLE_FINANCE', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN']" class="inline-flex gap-1.5">
                      <button type="button" class="px-2.5 py-1 text-xs font-semibold rounded bg-[#15803D] text-white hover:opacity-90" (click)="onDecideFnf(item, 'APPROVED')">
                        Approve FnF
                      </button>
                      <button type="button" class="px-2.5 py-1 text-xs font-semibold rounded bg-[#B91C1C] text-white hover:opacity-90" (click)="onDecideFnf(item, 'HOLD')">
                        Hold
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-4 py-8 text-center text-sm text-slate-500">
                    No offboarding or FnF settlement cases found.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
})
export class OffboardingFnfScreenComponent implements OnInit {
  private readonly api = inject(HrmsApiService);
  private readonly userStore = inject(UserProfileStore);
  private readonly notifStore = inject(NotificationStore);

  readonly cases = signal<OffboardingCaseItem[]>([]);
  readonly demoMode = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly feedbackMessage = signal<string | null>(null);
  readonly canViewAllCases = computed(() =>
    this.userStore.hasRole(['ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_SUPER_ADMIN'])
  );
  readonly visibleCases = computed(() => {
    const all = this.cases();
    if (this.canViewAllCases()) {
      return all;
    }
    const myId = this.userStore.profile()?.employeeId;
    return myId ? all.filter((c) => c.employeeId === myId) : [];
  });

  employeeId = this.userStore.profile()?.employeeId ?? '';
  employeeName = this.userStore.profile()?.fullName ?? '';
  lastWorkingDay = '2027-02-28';
  reason = 'Career Progression';
  checkerRemarks = 'All IT assets & access badges returned.';

  async ngOnInit(): Promise<void> {
    const profile = this.userStore.profile();
    if (profile?.employeeId) {
      this.employeeId = profile.employeeId;
    }
    if (profile?.fullName) {
      this.employeeName = profile.fullName;
    }
    this.errorMessage.set(null);
    try {
      const list = await firstValueFrom(this.api.getOffboardingCases());
      this.cases.set(list);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.cases.set(DEMO_OFFBOARDING_CASES);
      } else {
        this.cases.set([]);
        this.demoMode.set(false);
        this.errorMessage.set(
          this.extractHttpError(err, 'Failed to load offboarding cases.')
        );
      }
    }
  }

  async onSubmitResignation(): Promise<void> {
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    const targetEmployeeId = !this.canViewAllCases()
      ? (this.userStore.profile()?.employeeId ?? this.employeeId)
      : this.employeeId;
    this.employeeId = targetEmployeeId;

    try {
      const created = await firstValueFrom(
        this.api.submitResignation({
          employeeId: targetEmployeeId,
          employeeName: this.employeeName,
          lastWorkingDay: this.lastWorkingDay,
          reason: this.reason,
        })
      );
      this.cases.update((list) => [created, ...list]);
      this.demoMode.set(false);
      this.feedbackMessage.set(`Resignation case ${created.caseId} submitted for ${created.employeeName}.`);
      this.notifStore.push(
        'Resignation Submitted',
        `Exit request logged for ${this.employeeName} (LWD: ${this.lastWorkingDay}).`,
        'SCR-13',
        `[HRMS Portal] Resignation Submitted: ${targetEmployeeId}`
      );
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        const demoCase: OffboardingCaseItem = {
          caseId: `OFF-${Math.floor(410 + Math.random() * 500)}`,
          employeeId: targetEmployeeId,
          employeeName: this.employeeName,
          lastWorkingDay: this.lastWorkingDay,
          reason: this.reason,
          assetClearance: 'PENDING',
          fnfStatus: 'PENDING_CHECKER',
          fnfAmount: 'INR 1,45,000',
        };
        this.cases.update((list) => [demoCase, ...list]);
        this.feedbackMessage.set(`Demo Mode: Resignation case ${demoCase.caseId} logged locally.`);
        this.notifStore.push(
          'Resignation Submitted',
          `Exit request logged for ${this.employeeName} (LWD: ${this.lastWorkingDay}).`,
          'SCR-13',
          `[HRMS Portal] Resignation Submitted: ${targetEmployeeId}`
        );
      } else {
        this.demoMode.set(false);
        this.errorMessage.set(
          this.extractHttpError(err, 'Failed to submit resignation request.')
        );
      }
    } finally {
      this.submitting.set(false);
    }
  }

  async onDecideFnf(item: OffboardingCaseItem, decision: 'APPROVED' | 'HOLD'): Promise<void> {
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    try {
      const updated = await firstValueFrom(this.api.decideFnf(item.caseId, decision, this.checkerRemarks));
      this.cases.update((list) => list.map((c) => (c.caseId === item.caseId ? updated : c)));
      this.demoMode.set(false);
      this.feedbackMessage.set(`FnF decision ${decision} recorded for ${item.caseId}.`);
      this.notifStore.push(
        `FnF Settlement ${decision}`,
        `4-Eyes Checker marked ${item.caseId} (${item.employeeName}) as ${decision}.`,
        'SCR-13',
        `[HRMS Portal] FnF ${decision}: ${item.caseId}`
      );
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.cases.update((list) =>
          list.map((c) =>
            c.caseId === item.caseId
              ? {
                  ...c,
                  fnfStatus: decision,
                  assetClearance: decision === 'APPROVED' ? 'CLEARED' : c.assetClearance,
                  remarks: this.checkerRemarks,
                }
              : c
          )
        );
        this.feedbackMessage.set(`Demo Mode: FnF decision ${decision} applied to ${item.caseId}.`);
        this.notifStore.push(
          `FnF Settlement ${decision}`,
          `4-Eyes Checker marked ${item.caseId} (${item.employeeName}) as ${decision}.`,
          'SCR-13',
          `[HRMS Portal] FnF ${decision}: ${item.caseId}`
        );
      } else {
        this.demoMode.set(false);
        this.errorMessage.set(
          this.extractHttpError(err, `Failed to record FnF decision ${decision} for ${item.caseId}.`)
        );
      }
    }
  }

  private isBackendOffline(err: unknown): boolean {
    if (!(err instanceof HttpErrorResponse)) {
      return false;
    }
    return err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
  }

  private extractHttpError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error;
      if (typeof body === 'string' && body.trim().length > 0) {
        return `HTTP ${err.status}: ${body.trim()}`;
      }
      if (body && typeof body === 'object') {
        const obj = body as { message?: string; error?: string; detail?: string };
        const msg = obj.message ?? obj.error ?? obj.detail;
        if (typeof msg === 'string' && msg.trim().length > 0) {
          return `HTTP ${err.status}: ${msg.trim()}`;
        }
      }
      return err.message || `HTTP ${err.status} ${err.statusText}`.trim() || fallback;
    }
    return err instanceof Error ? err.message : fallback;
  }
}
