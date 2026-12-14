import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { EmployeeProfile, HrmsApiService } from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_EMPLOYEE: EmployeeProfile = {
  employeeId: 'EMP1001',
  employerEntityId: 'ENT-01',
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

const DEMO_EMPLOYEES: Record<string, EmployeeProfile> = {
  EMP1001: DEMO_EMPLOYEE,
  'EMP-0001': {
    ...DEMO_EMPLOYEE,
    employeeId: 'EMP-0001',
    employerEntityId: 'ENT-01',
    fullName: 'Vikramaditya Rao',
    designation: 'Portal Super Admin',
    grade: 'E2',
    panMasked: 'VIKRA****R',
    uanNumber: '100112233445',
    allocation: {
      allocationType: 'INTERNAL',
      clientCode: 'CORP-SEC',
      projectCode: 'PRJ-HRMS-PLATFORM',
      clientBgvCleared: true,
    },
  },
  'EMP-3088': {
    ...DEMO_EMPLOYEE,
    employeeId: 'EMP-3088',
    employerEntityId: 'ENT-01',
    fullName: 'Siddharth Verma',
    designation: 'Senior Software Engineer',
    grade: 'C2B',
    panMasked: 'SIDDH****V',
    uanNumber: '100556677889',
  },
  'EMP-1024': {
    ...DEMO_EMPLOYEE,
    employeeId: 'EMP-1024',
    employerEntityId: 'ENT-01',
    fullName: 'Ananya Deshmukh',
    designation: 'Lead HR Operations',
    grade: 'C2B',
    panMasked: 'ANANY****D',
    uanNumber: '100443322110',
  },
};

/**
 * SCR-09: Employee Master, Employer Entity & PII-Masked Profile (`/employees/directory`).
 */
@Component({
  selector: 'app-employee-master-screen',
  standalone: true,
  imports: [FormsModule, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-slate-500 font-mono">SCR-09 · employee-master-service</p>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </div>

      <div class="space-y-6">
        @if (loadError()) {
          <div role="alert" class="hrms-card border-l-4 border-l-red-600 bg-red-50/40 py-3 px-4 text-sm text-[#B91C1C]">
            {{ loadError() }}
          </div>
        }

        <section class="hrms-card flex flex-wrap items-end gap-4">
          @if (canLookupOthers()) {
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
          } @else {
            <div class="flex-1 min-w-[220px]">
              <span class="block text-xs font-semibold text-slate-600 mb-1">My Employee Profile (Self-Service)</span>
              <span class="hrms-mono-id">{{ employeeIdInput }}</span>
            </div>
          }
        </section>

        @if (employee(); as emp) {
          <section class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <article class="hrms-card space-y-4">
              <div class="flex flex-wrap items-center justify-between">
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

              <div *appHasRole="['ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_RISK_AUDITOR', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_SUPER_ADMIN']" class="border-t border-slate-200 pt-4 space-y-3">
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
                @if (unmaskError()) {
                  <p class="text-xs font-medium text-[#B91C1C]">
                    {{ unmaskError() }}
                  </p>
                }
                @if (auditEventId()) {
                  <p class="text-xs text-slate-600">
                    Audit Event Recorded: <span class="hrms-mono-id">{{ auditEventId() }}</span>
                  </p>
                }
              </div>
            </article>

            <article class="hrms-card space-y-4">
              <div class="flex flex-wrap items-center justify-between">
                <h2 class="text-base font-semibold text-slate-900">Project &amp; Client Allocation</h2>
                <span class="hrms-badge-green">{{ emp.allocation?.allocationType ?? 'UNALLOCATED' }}</span>
              </div>

              <dl class="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt class="text-xs text-slate-500">Client Code</dt>
                  <dd class="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                    {{ emp.allocation?.clientCode ?? '—' }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-500">Project Code</dt>
                  <dd class="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                    {{ emp.allocation?.projectCode ?? '—' }}
                  </dd>
                </div>
                <div class="col-span-2">
                  <dt class="text-xs text-slate-500">Client BGV Gate</dt>
                  <dd class="mt-1">
                    <span [class]="emp.allocation?.clientBgvCleared ? 'hrms-badge-green' : 'hrms-badge-red'">
                      {{ emp.allocation?.clientBgvCleared ? 'CLEARED FOR BILLING' : 'PENDING CLIENT BGV' }}
                    </span>
                  </dd>
                </div>
              </dl>
            </article>
          </section>
        }
      </div>
    </div>
  `,
})
export class EmployeeMasterScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  employeeIdInput = '';
  unmaskReason = 'Statutory Form 16 Verification';

  readonly employee = signal<EmployeeProfile | null>(null);
  readonly unmaskedPan = signal<string | null>(null);
  readonly auditEventId = signal<string | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly unmaskError = signal<string | null>(null);
  readonly unmasking = signal<boolean>(false);
  readonly demoMode = signal<boolean>(false);
  readonly canLookupOthers = computed(() =>
    this.userStore.hasRole(['ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_MANAGER', 'ROLE_SUPER_ADMIN'])
  );

  ngOnInit(): void {
    const selfId = this.userStore.profile()?.employeeId;
    if (selfId) {
      this.employeeIdInput = selfId;
    }
    if (selfId || !this.canLookupOthers()) void this.loadEmployee();
  }

  async loadEmployee(): Promise<void> {
    const selfProfile = this.userStore.profile();
    const id = this.canLookupOthers() ? this.employeeIdInput.trim() : selfProfile?.employeeId;
    if (!id) {
      this.employee.set(null);
      this.loadError.set(this.canLookupOthers() ? 'Enter an employee ID.' : 'Your account is not linked to an employee record. Contact HR to link your account.');
      return;
    }
    this.employeeIdInput = id;
    this.unmaskedPan.set(null);
    this.auditEventId.set(null);
    this.loadError.set(null);
    this.unmaskError.set(null);

    try {
      const profile = await firstValueFrom(this.api.getEmployee(id));
      this.employee.set(profile);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        const preset = DEMO_EMPLOYEES[id.toUpperCase()];
        const matchesSelf = selfProfile && selfProfile.employeeId === id;
        if (preset) {
          this.employee.set(preset);
        } else if (matchesSelf) {
          this.employee.set({
            ...DEMO_EMPLOYEE,
            employeeId: id,
            fullName: selfProfile.fullName,
            designation: selfProfile.designation || 'Software Engineer',
            grade: 'C2B',
            employerEntityId: selfProfile.employerEntityId || DEMO_EMPLOYEE.employerEntityId,
          });
        } else {
          this.employee.set({
            ...DEMO_EMPLOYEE,
            employeeId: id,
            fullName: `Employee ${id}`,
            designation: 'Software Engineer',
            grade: 'C2A',
          });
        }
        this.demoMode.set(true);
      } else {
        this.employee.set(null);
        this.demoMode.set(false);
        this.loadError.set(
          this.extractHttpError(err, `Unable to load employee profile for ${id}.`)
        );
      }
    }
  }

  async onUnmaskPan(employeeId: string): Promise<void> {
    this.unmasking.set(true);
    this.unmaskError.set(null);
    const reason = this.unmaskReason.trim() || 'Statutory Verification';

    try {
      const res = await firstValueFrom(
        this.api.unmaskEmployeePii(employeeId, { field: 'PAN', reason })
      );
      this.demoMode.set(false);
      this.unmaskedPan.set(res.value);
      this.auditEventId.set(res.auditEventId);
    } catch (err) {
      const isOfflineStatus = this.isBackendOffline(err);
      const isReachableHttpError = err instanceof HttpErrorResponse && !isOfflineStatus;

      if (!isReachableHttpError && (this.demoMode() || isOfflineStatus)) {
        this.demoMode.set(true);
        this.unmaskedPan.set('ABCDE1234K');
        this.auditEventId.set(`evt-demo-${Math.floor(100000 + Math.random() * 900000)}`);
      } else {
        this.demoMode.set(false);
        this.unmaskedPan.set(null);
        this.auditEventId.set(null);
        this.unmaskError.set(
          this.extractHttpError(err, 'Unable to unmask PAN. Access denied or unsupported field.')
        );
      }
    } finally {
      this.unmasking.set(false);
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
