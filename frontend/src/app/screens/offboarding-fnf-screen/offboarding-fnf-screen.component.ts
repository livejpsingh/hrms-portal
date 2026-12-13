import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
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

      <section class="hrms-card space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Submit Resignation &amp; Exit Request</h2>
        <form (ngSubmit)="onSubmitResignation()" class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Employee ID</label>
            <input [(ngModel)]="employeeId" name="employeeId" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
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
              @for (item of cases(); track item.caseId) {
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

  employeeId = this.userStore.profile()?.employeeId ?? 'EMP-3088';
  employeeName = this.userStore.profile()?.fullName ?? 'Siddharth Verma';
  lastWorkingDay = '2027-02-28';
  reason = 'Career Progression';
  checkerRemarks = 'All IT assets & access badges returned.';

  async ngOnInit(): Promise<void> {
    try {
      const list = await firstValueFrom(this.api.getOffboardingCases());
      this.cases.set(list.length > 0 ? list : DEMO_OFFBOARDING_CASES);
      this.demoMode.set(false);
    } catch {
      this.demoMode.set(true);
      this.cases.set(DEMO_OFFBOARDING_CASES);
    }
  }

  async onSubmitResignation(): Promise<void> {
    this.submitting.set(true);
    try {
      const created = await firstValueFrom(
        this.api.submitResignation({
          employeeId: this.employeeId,
          employeeName: this.employeeName,
          lastWorkingDay: this.lastWorkingDay,
          reason: this.reason,
        })
      );
      this.cases.update((list) => [created, ...list]);
      this.demoMode.set(false);
    } catch {
      this.demoMode.set(true);
      const demoCase: OffboardingCaseItem = {
        caseId: `OFF-${Math.floor(410 + Math.random() * 500)}`,
        employeeId: this.employeeId,
        employeeName: this.employeeName,
        lastWorkingDay: this.lastWorkingDay,
        reason: this.reason,
        assetClearance: 'PENDING',
        fnfStatus: 'PENDING_CHECKER',
        fnfAmount: 'INR 1,45,000',
      };
      this.cases.update((list) => [demoCase, ...list]);
    } finally {
      this.submitting.set(false);
      this.notifStore.push(
        'Resignation Submitted',
        `Exit request logged for ${this.employeeName} (LWD: ${this.lastWorkingDay}).`,
        'SCR-13',
        `[HRMS Portal] Resignation Submitted: ${this.employeeId}`
      );
    }
  }

  async onDecideFnf(item: OffboardingCaseItem, decision: 'APPROVED' | 'HOLD'): Promise<void> {
    try {
      const updated = await firstValueFrom(this.api.decideFnf(item.caseId, decision, this.checkerRemarks));
      this.cases.update((list) => list.map((c) => (c.caseId === item.caseId ? updated : c)));
      this.demoMode.set(false);
    } catch {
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
    } finally {
      this.notifStore.push(
        `FnF Settlement ${decision}`,
        `4-Eyes Checker marked ${item.caseId} (${item.employeeName}) as ${decision}.`,
        'SCR-13',
        `[HRMS Portal] FnF ${decision}: ${item.caseId}`
      );
    }
  }
}
