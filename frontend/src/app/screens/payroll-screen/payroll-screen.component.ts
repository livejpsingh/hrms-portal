import { downloadFile } from '../../shared/download';
import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import {
  HrmsApiService,
  PayrollBatchRunResponse,
  PayslipItem,
} from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_PAYSLIPS: PayslipItem[] = [
  {
    payrollId: 'PAY-202611-1001',
    payMonth: '2026-11',
    employerTan: 'MUMT12345E',
    grossEarnings: 230000,
    totalDeductions: 47100,
    netPay: 182900,
    payslipDocId: 'DOC-PAY-1001',
    form16DocId: 'F16-FY2627-1001',
  },
  {
    payrollId: 'PAY-202610-1001',
    payMonth: '2026-10',
    employerTan: 'MUMT12345E',
    grossEarnings: 230000,
    totalDeductions: 47100,
    netPay: 182900,
    payslipDocId: 'DOC-PAY-0998',
    form16DocId: 'F16-FY2627-1001',
  },
  {
    payrollId: 'PAY-202512-1001',
    payMonth: '2025-12',
    employerTan: 'MUMT12345E',
    grossEarnings: 215000,
    totalDeductions: 42500,
    netPay: 172500,
    payslipDocId: 'DOC-PAY-0880',
    form16DocId: 'F16-FY2526-1001',
  },
];

/**
 * SCR-10 / SCR-11: Payroll Batch Runner & Employee Payslips (`/payroll/console`, `/payroll/my-payslips`).
 */
@Component({
  selector: 'app-payroll-screen',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between">
        <div class="flex items-center gap-3">
          <a [routerLink]="userStore.defaultDashboardRoute()" class="hrms-btn-secondary text-xs">
            ← Dashboard
          </a>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">Payroll &amp; Statutory Console</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-10 / SCR-11 · payroll-statutory-service</p>
          </div>
        </div>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </header>

      <main class="max-w-7xl mx-auto px-2 md:px-6 py-4 md:py-8 space-y-6">
        @if (errorMessage()) {
          <div class="hrms-card border-l-4 border-l-red-600 bg-red-50/40 py-3 px-4 text-sm text-[#B91C1C]">
            {{ errorMessage() }}
          </div>
        }

        @if (consoleView) {
        <section *appHasRole="['ROLE_PAYROLL_ADMIN', 'ROLE_FINANCE', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Run Monthly Payroll Batch</h2>
            <span class="hrms-badge-amber">ROLE_PAYROLL_ADMIN</span>
          </div>

          <form (ngSubmit)="onRunBatch()" class="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Employer Entity ID</label>
              <input
                type="text"
                name="employerEntityId"
                [(ngModel)]="employerEntityId"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Pay Month (YYYY-MM)</label>
              <input
                type="text"
                name="payMonth"
                [(ngModel)]="payMonth"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div class="flex items-center gap-2 pb-2">
              <input
                id="includeForm16"
                type="checkbox"
                name="includeForm16"
                [(ngModel)]="includeForm16"
                class="h-4 w-4 rounded border-slate-300"
              />
              <label for="includeForm16" class="text-sm text-slate-700">Include Form 16</label>
            </div>

            <div class="flex justify-end">
              <button type="submit" class="hrms-btn-primary text-sm" [disabled]="runningBatch()">
                {{ runningBatch() ? 'Queuing...' : 'Queue Payroll Batch' }}
              </button>
            </div>
          </form>

          <button type="button" class="hrms-btn-secondary" (click)="exportEcr()">Export EPFO ECR</button>
          <span class="text-xs text-slate-600">All entities for the selected month</span>
          @if (lastBatch(); as batch) {
            <div class="rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm flex flex-wrap items-center justify-between gap-2">
              <span>
                Batch <span class="hrms-mono-id">{{ batch.batchId }}</span> ·
                {{ batch.totalEmployees }} employees
              </span>
              <span class="hrms-badge-green">{{ batch.status }}</span>
            </div>
          }
        </section>

        } @else {
        <section class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <h2 class="text-base font-semibold text-slate-900">My Payslips &amp; Form 16</h2>
            <div class="flex flex-wrap items-center gap-2">
              <input
                type="number"
                [(ngModel)]="selectedYear"
                class="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
              />
              <button type="button" class="hrms-btn-secondary text-xs" (click)="loadPayslips()">
                Load Year
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Payroll ID</th>
                  <th class="px-4 py-3">Pay Month</th>
                  <th class="px-4 py-3">Employer TAN</th>
                  <th class="px-4 py-3">Gross Earnings</th>
                  <th class="px-4 py-3">Deductions</th>
                  <th class="px-4 py-3">Net Pay</th>
                  <th class="px-4 py-3">Documents</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (slip of payslips(); track slip.payrollId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ slip.payrollId }}</span></td>
                    <td class="px-4 py-3 font-mono text-xs">{{ slip.payMonth }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ slip.employerTan }}</td>
                    <td class="px-4 py-3">{{ slip.grossEarnings | currency: 'INR':'symbol':'1.0-0' }}</td>
                    <td class="px-4 py-3 text-red-700">{{ slip.totalDeductions | currency: 'INR':'symbol':'1.0-0' }}</td>
                    <td class="px-4 py-3 font-semibold text-slate-900">
                      {{ slip.netPay | currency: 'INR':'symbol':'1.0-0' }}
                    </td>
                    <td class="px-4 py-3 font-mono text-xs text-slate-600">
                      <button type="button" class="hrms-btn-secondary" [disabled]="demoMode()" (click)="printSlip(slip)">Print Payslip</button>
                      @if (slip.form16DocId) {
                        <button type="button" class="hrms-btn-secondary" [disabled]="demoMode()" (click)="form16(slip)">Download Form 16</button>
                      }
                      {{ slip.payslipDocId }} · {{ slip.form16DocId }}
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-4 py-6 text-center text-slate-500">
                      No payslips available for {{ selectedYear }}.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
        }
      </main>
    </div>
  `,
})
export class PayrollScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  employerEntityId = 'ENT-01';
  payMonth = '2026-11';
  includeForm16 = false;
  selectedYear = 2026;

  readonly payslips = signal<PayslipItem[]>([]);
  readonly lastBatch = signal<PayrollBatchRunResponse | null>(null);
  readonly runningBatch = signal<boolean>(false);
  readonly demoMode = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly consoleView = inject(ActivatedRoute).snapshot.routeConfig?.path === 'payroll/console';

  async exportEcr(): Promise<void> {
    const month = this.payMonth.trim();
    this.errorMessage.set(null);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      this.errorMessage.set('Choose a month in YYYY-MM format.');
      return;
    }
    try {
      downloadFile(await firstValueFrom(this.api.getEcr(month)), 'ECR-' + month + '.txt');
    } catch (err) {
      this.errorMessage.set(this.extractHttpError(err));
    }
  }

  async form16(slip: PayslipItem): Promise<void> {
    this.errorMessage.set(null);
    try {
      const pdf = await firstValueFrom(this.api.downloadForm16(slip.form16DocId));
      downloadFile(pdf, slip.form16DocId + '.pdf');
    } catch (err) {
      this.errorMessage.set(err instanceof HttpErrorResponse && err.status === 404
        ? 'Form 16 has not been issued for this record.' : 'Form 16 is unavailable. Contact payroll.');
    }
  }

  printSlip(slip: PayslipItem): void {
    const page = window.open('', '_blank');
    if (!page) {
      this.errorMessage.set('Allow pop-ups to print a payslip.');
      return;
    }
    page.opener = null;
    page.document.title = 'Payslip ' + slip.payMonth;
    const summary = page.document.createElement('pre');
    summary.style.cssText = 'font:16px/2 sans-serif;margin:3rem';
    summary.textContent = [
      page.document.title, this.userStore.profile()?.fullName, this.userStore.profile()?.employeeId,
      'Payroll ID: ' + slip.payrollId, 'Employer TAN: ' + slip.employerTan,
      'Gross earnings: INR ' + slip.grossEarnings, 'Deductions: INR ' + slip.totalDeductions,
      'Net pay: INR ' + slip.netPay
    ].join('\n');
    page.document.body.append(summary);
    page.print();
  }

  ngOnInit(): void {
    if (!this.consoleView) void this.loadPayslips();
  }

  async loadPayslips(): Promise<void> {
    const employeeId = this.userStore.profile()?.employeeId;
    if (!employeeId) {
      this.payslips.set([]);
      this.errorMessage.set('Your account is not linked to an employee record. Contact HR to link your account.');
      return;
    }
    this.errorMessage.set(null);
    try {
      const items = await firstValueFrom(this.api.getMyPayslips(this.selectedYear, employeeId));
      this.payslips.set(items);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        const yearPrefix = `${this.selectedYear}-`;
        this.payslips.set(DEMO_PAYSLIPS.filter((p) => p.payMonth.startsWith(yearPrefix)));
        this.demoMode.set(true);
      } else {
        this.payslips.set([]);
        this.demoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err));
      }
    }
  }

  async onRunBatch(): Promise<void> {
    this.runningBatch.set(true);
    this.errorMessage.set(null);
    try {
      const res = await firstValueFrom(
        this.api.runPayrollBatch({
          employerEntityId: this.employerEntityId.trim(),
          payMonth: this.payMonth.trim(),
          includeForm16: this.includeForm16,
        })
      );
      this.lastBatch.set(res);
      this.demoMode.set(false);
    } catch (err) {
      this.lastBatch.set(null);
      this.errorMessage.set(this.extractHttpError(err));
    } finally {
      this.runningBatch.set(false);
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
}
