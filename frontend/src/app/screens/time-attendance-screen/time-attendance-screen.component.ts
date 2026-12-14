import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import {
  HrmsApiService,
  TimesheetEntry,
  TimesheetStatus,
} from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_TIMESHEETS: TimesheetEntry[] = [
  {
    timesheetId: 'TS-2026-W48-1001',
    employeeId: 'EMP-1001',
    employeeName: 'Aarav Sharma',
    weekStartDate: '2026-11-23',
    projectCode: 'PRJ-FINTECH-CORE',
    billableHours: 40,
    nonBillableHours: 2,
    nightShiftDays: 0,
    lopDays: 0,
    leaveDays: 0,
    status: 'APPROVED',
    approvedBy: 'MGR-204',
    remarks: 'Sprint 14 delivery',
  },
  {
    timesheetId: 'TS-2026-W49-1001',
    employeeId: 'EMP-1001',
    employeeName: 'Aarav Sharma',
    weekStartDate: '2026-11-30',
    projectCode: 'PRJ-FINTECH-CORE',
    billableHours: 32,
    nonBillableHours: 4,
    nightShiftDays: 2,
    lopDays: 0,
    leaveDays: 1,
    status: 'SUBMITTED',
    remarks: 'Includes 2 night-shift deployments and 1 day planned leave',
  },
  {
    timesheetId: 'TS-2026-W49-1042',
    employeeId: 'EMP-1042',
    employeeName: 'Priya Nair',
    weekStartDate: '2026-11-30',
    projectCode: 'PRJ-BANK-CLOUD',
    billableHours: 36,
    nonBillableHours: 0,
    nightShiftDays: 1,
    lopDays: 0.5,
    leaveDays: 0,
    status: 'SUBMITTED',
    remarks: 'Half-day LOP adjusted',
  },
];

/**
 * SCR-12: Weekly Timesheets, Night-Shift, LOP/Leave & Manager Approval (`/time/timesheets`).
 */
@Component({
  selector: 'app-time-attendance-screen',
  standalone: true,
  imports: [FormsModule, RouterLink, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <a [routerLink]="userStore.defaultDashboardRoute()" class="hrms-btn-secondary text-xs">
            ← Dashboard
          </a>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">Time &amp; Attendance</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-12 · time-attendance-service (HRMS-801)</p>
          </div>
        </div>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
        @if (errorMessage()) {
          <div class="hrms-card border-l-4 border-l-red-600 bg-red-50/40 py-3 px-4 text-sm text-[#B91C1C]">
            {{ errorMessage() }}
          </div>
        }

        <section class="hrms-card space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Submit Weekly Timesheet</h2>
            <span class="hrms-mono-id">{{ activeEmployeeId() }}</span>
          </div>

          <form (ngSubmit)="onSubmitTimesheet()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Week Start Date</label>
              <input
                type="date"
                name="weekStartDate"
                [(ngModel)]="weekStartDate"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Project Code</label>
              <input
                type="text"
                name="projectCode"
                [(ngModel)]="projectCode"
                required
                placeholder="PRJ-FINTECH-CORE"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Billable Hours</label>
              <input
                type="number"
                name="billableHours"
                [(ngModel)]="billableHours"
                min="0"
                max="80"
                step="0.5"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Non-Billable Hours</label>
              <input
                type="number"
                name="nonBillableHours"
                [(ngModel)]="nonBillableHours"
                min="0"
                max="40"
                step="0.5"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Night-Shift Days</label>
              <input
                type="number"
                name="nightShiftDays"
                [(ngModel)]="nightShiftDays"
                min="0"
                max="7"
                step="1"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">LOP Days</label>
              <input
                type="number"
                name="lopDays"
                [(ngModel)]="lopDays"
                min="0"
                max="7"
                step="0.5"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Leave Days</label>
              <input
                type="number"
                name="leaveDays"
                [(ngModel)]="leaveDays"
                min="0"
                max="7"
                step="0.5"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Remarks</label>
              <input
                type="text"
                name="remarks"
                [(ngModel)]="remarks"
                placeholder="Optional sprint / shift notes"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div class="sm:col-span-2 lg:col-span-4 flex items-center justify-between pt-2">
              @if (statusMessage(); as msg) {
                <p class="text-xs font-medium text-emerald-700">{{ msg }}</p>
              } @else {
                <span></span>
              }
              <button type="submit" class="hrms-btn-primary text-sm" [disabled]="submitting()">
                {{ submitting() ? 'Submitting...' : 'Submit Weekly Timesheet' }}
              </button>
            </div>
          </form>
        </section>

        <section
          *appHasRole="['ROLE_MANAGER', 'ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN']"
          class="hrms-card space-y-4 border-l-4 border-l-primary"
        >
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-semibold text-slate-900">Manager &amp; HR Ops Approval Queue</h2>
              <p class="text-xs text-slate-500">
                Approve or reject submitted timesheets before monthly payroll cutoff.
              </p>
            </div>
            <span class="hrms-badge-amber">{{ pendingApprovals().length }} PENDING</span>
          </div>

          @if (pendingApprovals().length === 0) {
            <p class="text-sm text-slate-500 py-4 text-center">
              All submitted timesheets have been reviewed.
            </p>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead class="hrms-table-header">
                  <tr>
                    <th class="px-4 py-3">Timesheet ID</th>
                    <th class="px-4 py-3">Employee</th>
                    <th class="px-4 py-3">Week</th>
                    <th class="px-4 py-3">Project</th>
                    <th class="px-4 py-3">Billable / Non-Bill</th>
                    <th class="px-4 py-3">Night / LOP / Leave</th>
                    <th class="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 text-sm">
                  @for (entry of pendingApprovals(); track entry.timesheetId) {
                    <tr class="hover:bg-slate-50">
                      <td class="px-4 py-3"><span class="hrms-mono-id">{{ entry.timesheetId }}</span></td>
                      <td class="px-4 py-3">
                        <p class="font-medium text-slate-900">{{ entry.employeeName ?? entry.employeeId }}</p>
                        <p class="text-xs text-slate-500 font-mono">{{ entry.employeeId }}</p>
                      </td>
                      <td class="px-4 py-3 font-mono text-xs">{{ entry.weekStartDate }}</td>
                      <td class="px-4 py-3 font-mono text-xs">{{ entry.projectCode }}</td>
                      <td class="px-4 py-3 font-mono text-xs">
                        {{ entry.billableHours }}h / {{ entry.nonBillableHours }}h
                      </td>
                      <td class="px-4 py-3 font-mono text-xs">
                        {{ entry.nightShiftDays }}d · {{ entry.lopDays }}d · {{ entry.leaveDays }}d
                      </td>
                      <td class="px-4 py-3 text-right">
                        <div class="inline-flex gap-2">
                          <button
                            type="button"
                            class="hrms-btn-primary text-xs"
                            [disabled]="approvingId() === entry.timesheetId"
                            (click)="onDecision(entry, 'APPROVED')"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            class="hrms-btn-secondary text-xs"
                            [disabled]="approvingId() === entry.timesheetId"
                            (click)="onDecision(entry, 'REJECTED')"
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <section class="hrms-card space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Timesheet History</h2>
            <button type="button" class="hrms-btn-secondary text-xs" (click)="loadTimesheets()">
              Refresh
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Timesheet ID</th>
                  <th class="px-4 py-3">Employee</th>
                  <th class="px-4 py-3">Week</th>
                  <th class="px-4 py-3">Project</th>
                  <th class="px-4 py-3">Billable / Non-Bill</th>
                  <th class="px-4 py-3">Night / LOP / Leave</th>
                  <th class="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (entry of timesheets(); track entry.timesheetId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ entry.timesheetId }}</span></td>
                    <td class="px-4 py-3 font-mono text-xs">{{ entry.employeeId }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ entry.weekStartDate }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ entry.projectCode }}</td>
                    <td class="px-4 py-3 font-mono text-xs">
                      {{ entry.billableHours }}h / {{ entry.nonBillableHours }}h
                    </td>
                    <td class="px-4 py-3 font-mono text-xs">
                      {{ entry.nightShiftDays }}d · {{ entry.lopDays }}d · {{ entry.leaveDays }}d
                    </td>
                    <td class="px-4 py-3">
                      <span [class]="statusBadgeClass(entry.status)">{{ entry.status }}</span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-4 py-8 text-center text-sm text-slate-500">
                      No timesheet entries found.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  `,
})
export class TimeAttendanceScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  readonly timesheets = signal<TimesheetEntry[]>([]);
  readonly submitting = signal<boolean>(false);
  readonly approvingId = signal<string | null>(null);
  readonly demoMode = signal<boolean>(false);
  readonly statusMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly canApproveTimesheets = computed(() =>
    this.userStore.hasRole(['ROLE_MANAGER', 'ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN'])
  );

  readonly activeEmployeeId = computed(
    () => this.userStore.profile()?.employeeId ?? 'EMP-1001'
  );
  readonly pendingApprovals = computed(() =>
    this.timesheets().filter(
      (entry) => entry.status === 'SUBMITTED' || entry.status === 'PENDING_MANAGER'
    )
  );

  weekStartDate = '2026-12-07';
  projectCode = 'PRJ-FINTECH-CORE';
  billableHours = 40;
  nonBillableHours = 0;
  nightShiftDays = 0;
  lopDays = 0;
  leaveDays = 0;
  remarks = '';

  async ngOnInit(): Promise<void> {
    await this.loadTimesheets();
  }

  async loadTimesheets(): Promise<void> {
    const canViewAll = this.canApproveTimesheets();
    const myId = this.activeEmployeeId();
    this.errorMessage.set(null);
    try {
      const items = await firstValueFrom(this.api.listTimesheets(canViewAll ? undefined : myId));
      this.timesheets.set(items);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        const existingLocal = this.timesheets().filter(
          (t) => !DEMO_TIMESHEETS.some((d) => d.timesheetId === t.timesheetId)
        );
        const baseDemo = canViewAll
          ? DEMO_TIMESHEETS
          : DEMO_TIMESHEETS.filter((t) => t.employeeId === myId);
        this.timesheets.set([...existingLocal, ...baseDemo]);
      } else {
        this.timesheets.set([]);
        this.demoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err));
      }
    }
  }

  async onSubmitTimesheet(): Promise<void> {
    this.submitting.set(true);
    this.statusMessage.set(null);
    this.errorMessage.set(null);

    const payload = {
      employeeId: this.activeEmployeeId(),
      weekStartDate: this.weekStartDate,
      projectCode: this.projectCode.trim().toUpperCase(),
      billableHours: Number(this.billableHours),
      nonBillableHours: Number(this.nonBillableHours),
      nightShiftDays: Number(this.nightShiftDays),
      lopDays: Number(this.lopDays),
      leaveDays: Number(this.leaveDays),
      remarks: this.remarks.trim() || undefined,
    };

    try {
      const created = await firstValueFrom(this.api.submitTimesheet(payload));
      this.timesheets.update((list) => [created, ...list]);
      this.demoMode.set(false);
      this.statusMessage.set(`Timesheet ${created.timesheetId} submitted.`);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        const demoEntry: TimesheetEntry = {
          timesheetId: `TS-${Date.now().toString().slice(-6)}`,
          employeeName: this.userStore.profile()?.fullName ?? 'Demo Employee',
          status: 'SUBMITTED',
          ...payload,
        };
        this.timesheets.update((list) => [demoEntry, ...list]);
        this.statusMessage.set(`Timesheet ${demoEntry.timesheetId} queued in demo mode.`);
      } else {
        this.demoMode.set(false);
        this.statusMessage.set(null);
        this.errorMessage.set(this.extractHttpError(err));
      }
    } finally {
      this.submitting.set(false);
    }
  }

  async onDecision(entry: TimesheetEntry, decision: 'APPROVED' | 'REJECTED'): Promise<void> {
    this.approvingId.set(entry.timesheetId);
    this.errorMessage.set(null);
    try {
      const updated = await firstValueFrom(
        this.api.approveTimesheet(entry.timesheetId, {
          decision,
          approverId: this.activeEmployeeId(),
        })
      );
      this.timesheets.update((list) =>
        list.map((item) => (item.timesheetId === entry.timesheetId ? updated : item))
      );
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.timesheets.update((list) =>
          list.map((item) =>
            item.timesheetId === entry.timesheetId
              ? {
                  ...item,
                  status: decision,
                  approvedBy: this.activeEmployeeId(),
                }
              : item
          )
        );
      } else {
        this.demoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err));
      }
    } finally {
      this.approvingId.set(null);
    }
  }

  private isBackendOffline(err: unknown): boolean {
    if (!(err instanceof HttpErrorResponse)) {
      return false;
    }
    return err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
  }

  private extractHttpError(err: unknown): string {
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
      return err.message || `Request failed (${err.status})`;
    }
    return err instanceof Error ? err.message : 'Request failed.';
  }

  statusBadgeClass(status: TimesheetStatus): string {
    switch (status) {
      case 'APPROVED':
        return 'hrms-badge-green';
      case 'REJECTED':
        return 'hrms-badge-red';
      case 'PENDING_MANAGER':
      case 'SUBMITTED':
      default:
        return 'hrms-badge-amber';
    }
  }
}
