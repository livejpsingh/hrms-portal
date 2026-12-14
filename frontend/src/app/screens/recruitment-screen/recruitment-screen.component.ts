import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NotificationStore } from '../../core/state/notification.store';
import { UserProfileStore } from '../../core/state/user-profile.store';
import {
  CandidateApplicationItem,
  HrmsApiService,
  RequisitionResponse,
} from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_CANDIDATES: CandidateApplicationItem[] = [
  {
    applicationId: 'APP-2026-001',
    requisitionId: 'REQ-JD-001',
    candidateName: 'Aarav Sharma',
    candidateEmail: 'aarav.sharma@example.com',
    expYears: 9,
    skillsCsv: 'JDK 25, Spring Boot, Kafka, Kubernetes',
    education: 'B.Tech CS',
    status: 'APPLIED',
  },
  {
    applicationId: 'APP-2026-002',
    requisitionId: 'REQ-JD-002',
    candidateName: 'Meera Krishnan',
    candidateEmail: 'sneha.k@example.com',
    expYears: 6,
    skillsCsv: 'Angular 19, TypeScript, Tailwind CSS',
    education: 'B.E. IT',
    status: 'SELECTED',
  },
];

const DEMO_REQUISITIONS: RequisitionResponse[] = [
  {
    requisitionId: 'REQ-JD-001',
    status: 'OPEN',
    jobTitle: 'Senior Java Microservices Architect',
    grade: 'C3A',
    mandatorySkills: ['JDK 25', 'Spring Boot', 'Kafka', 'Dapr', 'Kubernetes'],
    minExpYears: 8,
    maxExpYears: 12,
    minEducation: 'B.Tech / M.Tech CS',
    clientAccount: 'BFSI-CITI-01',
    hiringManagerId: 'EMP1002',
  },
  {
    requisitionId: 'REQ-JD-002',
    status: 'OPEN',
    jobTitle: 'Lead Angular Frontend Engineer',
    grade: 'C2B',
    mandatorySkills: ['Angular 19', 'TypeScript', 'Tailwind CSS', 'RxJS'],
    minExpYears: 5,
    maxExpYears: 9,
    minEducation: 'B.E. / B.Tech',
    clientAccount: 'FINTECH-HSBC-02',
    hiringManagerId: 'EMP1008',
  },
];

/**
 * SCR-04 / SCR-05: Recruitment Job Requisitions & JD Competency Matrix (`/recruitment/jds`).
 */
@Component({
  selector: 'app-recruitment-screen',
  standalone: true,
  imports: [FormsModule, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-slate-500 font-mono">SCR-04 / SCR-05 · recruitment-service</p>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </div>

      <div class="space-y-6">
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

        @if (!candidatesOnly) {
        <section *appHasRole="['ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Create Job Requisition</h2>
            <span class="hrms-badge-green">ROLE_HR_RECRUITER</span>
          </div>

          <form (ngSubmit)="onCreateRequisition()" class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Job Title</label>
              <input
                type="text"
                name="jobTitle"
                [(ngModel)]="jobTitle"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="Senior Java Microservices Architect"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Grade</label>
              <input
                type="text"
                name="grade"
                [(ngModel)]="grade"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                placeholder="C3A"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Client Account</label>
              <input
                type="text"
                name="clientAccount"
                [(ngModel)]="clientAccount"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                placeholder="BFSI-CITI-01"
              />
            </div>

            <div class="md:col-span-2">
              <label class="block text-xs font-semibold text-slate-600 mb-1">
                Mandatory Skills (comma-separated)
              </label>
              <input
                type="text"
                name="skillsInput"
                [(ngModel)]="skillsInput"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="JDK 25, Spring Boot, Kafka, Dapr, Kubernetes"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Hiring Manager ID</label>
              <input
                type="text"
                name="hiringManagerId"
                [(ngModel)]="hiringManagerId"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                placeholder="EMP1002"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Min Experience (Yrs)</label>
              <input
                type="number"
                name="minExpYears"
                [(ngModel)]="minExpYears"
                min="0"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Max Experience (Yrs)</label>
              <input
                type="number"
                name="maxExpYears"
                [(ngModel)]="maxExpYears"
                min="0"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Min Education</label>
              <input
                type="text"
                name="minEducation"
                [(ngModel)]="minEducation"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                placeholder="B.Tech / M.Tech CS"
              />
            </div>

            <div class="md:col-span-3 flex justify-end">
              <button type="submit" class="hrms-btn-primary text-sm" [disabled]="submitting()">
                {{ submitting() ? 'Creating...' : 'Create Requisition' }}
              </button>
            </div>
          </form>
        </section>

        <section class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Active Job Requisitions</h2>
            <button type="button" class="hrms-btn-secondary text-xs" (click)="loadRequisitions()">
              Refresh
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Requisition ID</th>
                  <th class="px-4 py-3">Job Title</th>
                  <th class="px-4 py-3">Grade</th>
                  <th class="px-4 py-3">Client Account</th>
                  <th class="px-4 py-3">Exp (Yrs)</th>
                  <th class="px-4 py-3">Mandatory Skills</th>
                  <th class="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (req of requisitions(); track req.requisitionId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ req.requisitionId }}</span></td>
                    <td class="px-4 py-3 font-medium text-slate-900">{{ req.jobTitle ?? '—' }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ req.grade ?? '—' }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ req.clientAccount ?? '—' }}</td>
                    <td class="px-4 py-3">{{ req.minExpYears ?? 0 }}–{{ req.maxExpYears ?? 0 }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600">
                      {{ (req.mandatorySkills ?? []).join(', ') }}
                    </td>
                    <td class="px-4 py-3">
                      <span class="hrms-badge-green">{{ req.status }}</span>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-4 py-6 text-center text-slate-500">
                      No requisitions found.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        } @else {
        <!-- SCR-05: Candidate ATS & Pre-Onboarding Pipeline -->
        <section
          *appHasRole="['ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN']"
          class="hrms-card space-y-4"
        >
          <div class="flex flex-wrap items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Candidate ATS &amp; Pre-Onboarding Pipeline (SCR-05)</h2>
            <button type="button" class="hrms-btn-secondary text-xs" (click)="loadCandidates()">
              Refresh Candidates
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Application ID</th>
                  <th class="px-4 py-3">Candidate</th>
                  <th class="px-4 py-3">Requisition</th>
                  <th class="px-4 py-3">Exp</th>
                  <th class="px-4 py-3">Skills</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3 text-right">Pre-Onboarding</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (cand of candidates(); track cand.applicationId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ cand.applicationId }}</span></td>
                    <td class="px-4 py-3">
                      <div class="font-medium text-slate-900">{{ cand.candidateName }}</div>
                      <div class="text-xs text-slate-500">{{ cand.candidateEmail }}</div>
                    </td>
                    <td class="px-4 py-3 font-mono text-xs">{{ cand.requisitionId }}</td>
                    <td class="px-4 py-3 text-xs">{{ cand.expYears }} yrs</td>
                    <td class="px-4 py-3 text-xs text-slate-600">{{ cand.skillsCsv }}</td>
                    <td class="px-4 py-3">
                      <span [class]="cand.status === 'SELECTED' ? 'hrms-badge-green' : 'hrms-badge-amber'">{{ cand.status }}</span>
                    </td>
                    <td class="px-4 py-3 text-right">
                      @if (cand.status !== 'SELECTED') {
                        <button
                          type="button"
                          class="px-2.5 py-1 text-xs font-semibold rounded bg-[#1E3A8A] text-white hover:bg-[#1D4ED8]"
                          (click)="onTriggerPreOnboarding(cand)"
                        >
                          Trigger Pre-Onboarding &amp; BGV
                        </button>
                      } @else {
                        <span class="text-xs text-[#15803D] font-semibold">Risk &amp; BGV Triggered</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-4 py-6 text-center text-slate-500">
                      No candidate applications found.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
        }
      </div>
    </div>
  `,
})
export class RecruitmentScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);
  private readonly notifStore = inject(NotificationStore);

  readonly requisitions = signal<RequisitionResponse[]>([]);
  readonly candidates = signal<CandidateApplicationItem[]>([]);
  readonly demoMode = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly feedbackMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  jobTitle = 'Senior Java Microservices Architect';
  grade = 'C3A';
  skillsInput = 'JDK 25, Spring Boot, Kafka, Dapr, Kubernetes';
  minExpYears = 8;
  maxExpYears = 12;
  minEducation = 'B.Tech / M.Tech CS';
  clientAccount = 'BFSI-CITI-01';
  hiringManagerId = 'EMP1002';

  readonly candidatesOnly = inject(ActivatedRoute).snapshot.routeConfig?.path === 'recruitment/candidates';

  ngOnInit(): void {
    if (!this.candidatesOnly) {
      void this.loadRequisitions();
      return;
    }
    if (this.userStore.hasRole(['ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN'])) {
      void this.loadCandidates();
    }
  }

  async loadCandidates(): Promise<void> {
    this.errorMessage.set(null);
    try {
      const list = await firstValueFrom(this.api.getApplications());
      this.candidates.set(list);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        if (this.candidates().length === 0) {
          this.candidates.set(DEMO_CANDIDATES);
        }
        this.demoMode.set(true);
      } else {
        this.candidates.set([]);
        this.demoMode.set(false);
        this.errorMessage.set(
          this.extractHttpError(err, 'Failed to load candidate applications.')
        );
      }
    }
  }

  async onTriggerPreOnboarding(cand: CandidateApplicationItem): Promise<void> {
    this.feedbackMessage.set(null);
    this.errorMessage.set(null);

    try {
      await firstValueFrom(this.api.selectCandidate(cand.applicationId));
      this.demoMode.set(false);
      this.candidates.update((items) =>
        items.map((c) => (c.applicationId === cand.applicationId ? { ...c, status: 'SELECTED' } : c))
      );
      this.feedbackMessage.set(`Pre-Onboarding Risk & BGV triggered for ${cand.candidateName} (${cand.applicationId}).`);
      this.notifStore.push(
        'Pre-Onboarding Triggered',
        `Triggered Risk Audit & BGV for ${cand.candidateName} (${cand.applicationId}).`,
        'SCR-05',
        `[HRMS Portal] Pre-Onboarding Triggered: ${cand.applicationId}`
      );
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.candidates.update((items) =>
          items.map((c) => (c.applicationId === cand.applicationId ? { ...c, status: 'SELECTED' } : c))
        );
        this.feedbackMessage.set(`Pre-Onboarding Risk & BGV triggered for ${cand.candidateName} (${cand.applicationId}).`);
        this.notifStore.push(
          'Pre-Onboarding Triggered',
          `Triggered Risk Audit & BGV for ${cand.candidateName} (${cand.applicationId}).`,
          'SCR-05',
          `[HRMS Portal] Pre-Onboarding Triggered: ${cand.applicationId}`
        );
      } else {
        this.demoMode.set(false);
        this.errorMessage.set(
          this.extractHttpError(err, `Failed to trigger pre-onboarding for ${cand.applicationId}.`)
        );
      }
    }
  }

  async loadRequisitions(): Promise<void> {
    this.errorMessage.set(null);
    try {
      const list = await firstValueFrom(this.api.getRequisitions());
      this.requisitions.set(list);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        const existingLocal = this.requisitions().filter(
          (r) => !DEMO_REQUISITIONS.some((d) => d.requisitionId === r.requisitionId)
        );
        this.requisitions.set([...existingLocal, ...DEMO_REQUISITIONS]);
        this.demoMode.set(true);
      } else {
        this.requisitions.set([]);
        this.demoMode.set(false);
        this.errorMessage.set(
          this.extractHttpError(err, 'Failed to load job requisitions.')
        );
      }
    }
  }

  async onCreateRequisition(): Promise<void> {
    this.submitting.set(true);
    this.feedbackMessage.set(null);
    this.errorMessage.set(null);

    const payload = {
      jobTitle: this.jobTitle.trim(),
      grade: this.grade.trim(),
      mandatorySkills: this.skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
      minExpYears: Number(this.minExpYears),
      maxExpYears: Number(this.maxExpYears),
      minEducation: this.minEducation.trim(),
      clientAccount: this.clientAccount.trim(),
      hiringManagerId: this.hiringManagerId.trim(),
    };

    try {
      const created = await firstValueFrom(this.api.createRequisition(payload));
      this.demoMode.set(false);
      this.requisitions.update((items) => [{ ...payload, ...created }, ...items]);
      this.feedbackMessage.set(`Requisition ${created.requisitionId} created (${created.status}).`);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        const fallbackId = `REQ-JD-${Math.floor(100 + Math.random() * 900)}`;
        this.requisitions.update((items) => [
          { ...payload, requisitionId: fallbackId, status: 'OPEN' },
          ...items,
        ]);
        this.demoMode.set(true);
        this.feedbackMessage.set(`Demo Mode: Requisition ${fallbackId} added locally.`);
      } else {
        this.demoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err, 'Failed to create job requisition.'));
      }
    } finally {
      this.submitting.set(false);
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
