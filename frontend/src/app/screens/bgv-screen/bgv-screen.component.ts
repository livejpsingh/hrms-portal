import { PdfGeneratorService } from '../../core/services/pdf-generator.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { BgvCaseResponse, HrmsApiService } from '../../features/hrms-api.service';

const DEMO_BGV_CASE: BgvCaseResponse = {
  bgvCaseId: 'BGV-9001',
  applicationId: 'APP-2026-001',
  vendorCode: 'AUTHBRIDGE',
  overallStatus: 'GREEN',
  checks: [
    {
      checkType: 'EDUCATION',
      status: 'GREEN',
      docId: 'DOC-BGV-1',
      sha256: 'e3b0c44298fc1c149afbf4c8996fb924',
    },
    {
      checkType: 'UAN_HISTORY',
      status: 'GREEN',
      docId: 'DOC-BGV-3',
      sha256: '2c26b46b68ffc68ff99b453c1d304134',
    },
    {
      checkType: 'CRIMINAL_COURT_CHECK',
      status: 'GREEN',
      docId: 'DOC-BGV-4',
      sha256: '9f86d081884c7d659a2feaa0c55ad015',
    },
  ],
};

/**
 * SCR-07: BGV Vendor Tracking & WORM Report Viewer (`/bgv/cases`).
 */
@Component({
  selector: 'app-bgv-screen',
  standalone: true,
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between">
        <div class="flex items-center gap-3">
          <a [routerLink]="userStore.defaultDashboardRoute()" class="hrms-btn-secondary text-xs">
            ← Dashboard
          </a>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">BGV Case Tracking &amp; WORM Vault</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-07 · bgv-service</p>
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

        <section class="hrms-card flex flex-wrap items-end gap-4">
          <div class="flex-1 min-w-[220px]">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Application ID</label>
            <input
              type="text"
              [(ngModel)]="applicationId"
              class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              placeholder="APP-2026-001"
            />
          </div>
          <button type="button" class="hrms-btn-primary text-sm" (click)="lookupCase()">
            Lookup BGV Case
          </button>
        </section>

        @if (bgvCase(); as current) {
          <section class="hrms-card space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 class="text-base font-semibold text-slate-900">
                  Case <span class="hrms-mono-id">{{ current.bgvCaseId }}</span>
                </h2>
                <p class="text-xs text-slate-500">
                  Vendor: <span class="font-mono font-semibold">{{ current.vendorCode }}</span>
                </p>
              </div>
              <span [class]="badgeClass(current.overallStatus)">
                OVERALL: {{ current.overallStatus }}
              </span>
            </div>

            <button type="button" class="hrms-btn-secondary" [disabled]="demoMode()" (click)="report(current)">Report PDF</button>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead class="hrms-table-header">
                  <tr>
                    <th class="px-4 py-3">Check Type</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3">WORM Doc ID</th>
                    <th class="px-4 py-3">SHA-256 Checksum</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200 text-sm">
                  @for (check of current.checks; track check.docId ?? check.checkType) {
                    <tr class="hover:bg-slate-50">
                      <td class="px-4 py-3 font-medium text-slate-900">{{ check.checkType }}</td>
                      <td class="px-4 py-3">
                        <span [class]="badgeClass(check.status)">{{ check.status }}</span>
                      </td>
                      <td class="px-4 py-3"><span class="hrms-mono-id">{{ check.docId }}</span></td>
                      <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ check.sha256 }}
                        @if (check.sha256 && !demoMode()) {
                          <label class="block mt-2">Verify SHA-256 against a local file
                            <input type="file" class="block" (change)="verify($event, check.sha256, result)" />
                          </label>
                          <output #result></output>
                        }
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
export class BgvScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  applicationId = 'APP-2026-001';
  readonly bgvCase = signal<BgvCaseResponse | null>(null);
  readonly demoMode = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  private readonly pdf = inject(PdfGeneratorService);

  async verify(event: Event, expected: string, result: HTMLOutputElement): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      result.value = 'Choose a file up to 25 MB.';
      return;
    }
    input.disabled = true;
    result.value = 'Checking?';
    try {
      const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
      result.value = actual === expected.trim().toLowerCase() ? 'Checksum matches' : 'Checksum mismatch';
    } catch {
      result.value = 'Unable to verify the file.';
    } finally {
      input.disabled = false;
    }
  }

  report(current: BgvCaseResponse): void {
    const lines = [
      'Background verification summary: ' + current.bgvCaseId,
      'Vendor: ' + current.vendorCode + '   Status: ' + current.overallStatus,
      ...current.checks.flatMap(check => [
        check.checkType + ' - ' + check.status,
        'Document: ' + (check.docId || 'Pending'),
        check.sha256 || 'Checksum unavailable'
      ])
    ];
    try {
      this.pdf.downloadSummary('BGV-' + current.bgvCaseId + '.pdf', lines);
    } catch {
      this.errorMessage.set('Unable to create the single-page report.');
    }
  }

  ngOnInit(): void {
    void this.lookupCase();
  }

  async lookupCase(): Promise<void> {
    const id = this.applicationId.trim() || 'APP-2026-001';
    this.errorMessage.set(null);
    try {
      const data = await firstValueFrom(this.api.getBgvCase(id));
      this.bgvCase.set(data);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.bgvCase.set({ ...DEMO_BGV_CASE, applicationId: id });
        this.demoMode.set(true);
      } else {
        this.bgvCase.set(null);
        this.demoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err));
      }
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

  badgeClass(status: string): string {
    if (status === 'RED') return 'hrms-badge-red';
    if (status === 'AMBER' || status === 'PENDING' || status === 'IN_PROGRESS') {
      return 'hrms-badge-amber';
    }
    return 'hrms-badge-green';
  }
}
