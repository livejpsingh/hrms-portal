import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { EmployeeProfile, HrmsApiService } from '../../features/hrms-api.service';

const DEMO_EMPLOYEE: EmployeeProfile = {
  employeeId: 'EMP1001',
  employerEntityId: 'TCSL-IN',
  fullName: 'Arjun Mehta',
  employmentType: 'FTE',
  designation: 'Principal Architect',
  grade: 'C3A',
  panMasked: 'ABCDE****K',
  uanNumber: '100987654321',
  allocation: {
    allocationType: 'BILLABLE',
    clientCode: 'CITI-US',
    projectCode: 'PRJ-CITI-PAY-01',
    clientBgvCleared: true,
  },
};

/**
 * SCR-09: Employee Master, Employer Entity & PII-Masked Profile (`/employees/directory`).
 */
@Component({
  selector: 'app-employee-master-screen',
  standalone: true,
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <a [routerLink]="userStore.defaultDashboardRoute()" class="hrms-btn-secondary text-xs">
            ← Dashboard
          </a>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">Employee Master &amp; Allocation</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-09 · employee-master-service</p>
          </div>
        </div>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <section class="hrms-card flex flex-wrap items-end gap-4">
          <div class="flex-1 min-w-[220px]">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Employee ID</label>
            <input
              type="text"
              [(ngModel)]="employeeIdInput"
              class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              placeholder="EMP1001"
            />
          </div>
          <button type="button" class="hrms-btn-primary text-sm" (click)="loadEmployee()">
            Load Employee Profile
          </button>
        </section>

        @if (employee(); as emp) {
          <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article class="hrms-card space-y-4">
              <div class="flex items-center justify-between">
                <div>
                  <h2 class="text-base font-semibold text-slate-900">{{ emp.fullName }}</h2>
                  <p class="text-xs text-slate-500">{{ emp.designation }} · Grade {{ emp.grade }}</p>
                </div>
                <span class="hrms-badge-green">{{ emp.employmentType }}</span>
              </div>

              <dl class="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt class="text-xs text-slate-500">Employee ID</dt>
                  <dd class="mt-0.5"><span class="hrms-mono-id">{{ emp.employeeId }}</span></dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-500">Employer Entity</dt>
                  <dd class="mt-0.5 font-mono text-xs font-semibold text-slate-800">{{ emp.employerEntityId }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-500">UAN Number</dt>
                  <dd class="mt-0.5 font-mono text-xs text-slate-800">{{ emp.uanNumber }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-500">PAN (Masked by Default)</dt>
                  <dd class="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {{ unmaskedPan() ?? emp.panMasked }}
                  </dd>
                </div>
              </dl>

              <div class="border-t border-slate-200 pt-4 space-y-3">
                <label class="block text-xs font-semibold text-slate-600">
                  Audit Reason for PII Unmask (NFR-07)
                </label>
                <div class="flex flex-wrap gap-2">
                  <input
                    type="text"
                    [(ngModel)]="unmaskReason"
                    class="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    placeholder="Statutory Form 16 Verification"
                  />
                  <button
                    type="button"
                    class="hrms-btn-danger text-xs"
                    [disabled]="unmasking()"
                    (click)="onUnmaskPan(emp.employeeId)"
                  >
                    {{ unmasking() ? 'Logging Audit...' : 'Unmask PAN (Audit Logged)' }}
                  </button>
                </div>
                @if (auditEventId()) {
                  <p class="text-xs text-slate-600">
                    Audit Event Recorded: <span class="hrms-mono-id">{{ auditEventId() }}</span>
                  </p>
                }
              </div>
            </article>

            <article class="hrms-card space-y-4">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-semibold text-slate-900">Project &amp; Client Allocation</h2>
                <span class="hrms-badge-green">{{ emp.allocation.allocationType }}</span>
              </div>

              <dl class="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt class="text-xs text-slate-500">Client Code</dt>
                  <dd class="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                    {{ emp.allocation.clientCode }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-500">Project Code</dt>
                  <dd class="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                    {{ emp.allocation.projectCode }}
                  </dd>
                </div>
                <div class="col-span-2">
                  <dt class="text-xs text-slate-500">Client BGV Gate</dt>
                  <dd class="mt-1">
                    <span [class]="emp.allocation.clientBgvCleared ? 'hrms-badge-green' : 'hrms-badge-red'">
                      {{ emp.allocation.clientBgvCleared ? 'CLEARED FOR BILLING' : 'PENDING CLIENT BGV' }}
                    </span>
                  </dd>
                </div>
              </dl>
            </article>
          </section>
        }
      </main>
    </div>
  `,
})
export class EmployeeMasterScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  employeeIdInput = 'EMP1001';
  unmaskReason = 'Statutory Form 16 Verification';

  readonly employee = signal<EmployeeProfile | null>(null);
  readonly unmaskedPan = signal<string | null>(null);
  readonly auditEventId = signal<string | null>(null);
  readonly unmasking = signal<boolean>(false);
  readonly demoMode = signal<boolean>(false);

  ngOnInit(): void {
    const selfId = this.userStore.profile()?.employeeId;
    if (selfId) {
      this.employeeIdInput = selfId;
    }
    void this.loadEmployee();
  }

  async loadEmployee(): Promise<void> {
    const id = this.employeeIdInput.trim() || 'EMP1001';
    this.unmaskedPan.set(null);
    this.auditEventId.set(null);

    try {
      const profile = await firstValueFrom(this.api.getEmployee(id));
      this.employee.set(profile);
      this.demoMode.set(false);
    } catch {
      this.employee.set({ ...DEMO_EMPLOYEE, employeeId: id });
      this.demoMode.set(true);
    }
  }

  async onUnmaskPan(employeeId: string): Promise<void> {
    this.unmasking.set(true);
    const reason = this.unmaskReason.trim() || 'Statutory Verification';

    try {
      const res = await firstValueFrom(
        this.api.unmaskEmployeePii(employeeId, { field: 'PAN', reason })
      );
      this.unmaskedPan.set(res.value);
      this.auditEventId.set(res.auditEventId);
    } catch {
      this.demoMode.set(true);
      this.unmaskedPan.set('ABCDE1234K');
      this.auditEventId.set(`evt-demo-${Math.floor(100000 + Math.random() * 900000)}`);
    } finally {
      this.unmasking.set(false);
    }
  }
}
