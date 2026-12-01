import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { HrmsApiService, RequisitionResponse } from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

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
            <h1 class="text-lg font-semibold text-slate-900">Recruitment &amp; JD Matrix</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-04 / SCR-05 · recruitment-service</p>
          </div>
        </div>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
        @if (feedbackMessage()) {
          <div class="hrms-card border-l-4 border-l-green-600 py-3 px-4 text-sm text-slate-800">
            {{ feedbackMessage() }}
          </div>
        }

        <section *appHasRole="['ROLE_HR_RECRUITER', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-4">
          <div class="flex items-center justify-between">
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
          <div class="flex items-center justify-between">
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
      </main>
    </div>
  `,
})
export class RecruitmentScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  readonly requisitions = signal<RequisitionResponse[]>([]);
  readonly demoMode = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly feedbackMessage = signal<string | null>(null);

  jobTitle = 'Senior Java Microservices Architect';
  grade = 'C3A';
  skillsInput = 'JDK 25, Spring Boot, Kafka, Dapr, Kubernetes';
  minExpYears = 8;
  maxExpYears = 12;
  minEducation = 'B.Tech / M.Tech CS';
  clientAccount = 'BFSI-CITI-01';
  hiringManagerId = 'EMP1002';

  ngOnInit(): void {
    void this.loadRequisitions();
  }

  async loadRequisitions(): Promise<void> {
    try {
      const list = await firstValueFrom(this.api.getRequisitions());
      this.requisitions.set(list);
      this.demoMode.set(false);
    } catch {
      this.requisitions.set(DEMO_REQUISITIONS);
      this.demoMode.set(true);
    }
  }

  async onCreateRequisition(): Promise<void> {
    this.submitting.set(true);
    this.feedbackMessage.set(null);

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
      this.requisitions.update((items) => [{ ...payload, ...created }, ...items]);
      this.feedbackMessage.set(`Requisition ${created.requisitionId} created (${created.status}).`);
    } catch {
      const fallbackId = `REQ-JD-${Math.floor(100 + Math.random() * 900)}`;
      this.requisitions.update((items) => [
        { ...payload, requisitionId: fallbackId, status: 'OPEN' },
        ...items,
      ]);
      this.demoMode.set(true);
      this.feedbackMessage.set(`Demo Mode: Requisition ${fallbackId} added locally.`);
    } finally {
      this.submitting.set(false);
    }
  }
}
