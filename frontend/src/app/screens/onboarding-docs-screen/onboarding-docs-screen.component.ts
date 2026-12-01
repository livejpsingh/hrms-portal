import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import {
  HrmsApiService,
  OnboardingDocumentGenerateResponse,
} from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

interface DocumentBatchRecord {
  batchId: string;
  applicationId: string;
  docTypes: string[];
  triggerEsign: boolean;
  status: string;
}

const AVAILABLE_DOC_TYPES = [
  'OFFER_LETTER',
  'JOINING_LETTER',
  'APPOINTMENT_LETTER',
  'NDA',
  'IP_ASSIGNMENT',
];

/**
 * SCR-08: Offer, Joining & NDA Generator + e-Sign Vault (`/onboarding/documents`).
 */
@Component({
  selector: 'app-onboarding-docs-screen',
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
            <h1 class="text-lg font-semibold text-slate-900">Onboarding Documents &amp; e-Sign</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-08 · onboarding-docs-service</p>
          </div>
        </div>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <section *appHasRole="['ROLE_HR_OPS', 'ROLE_SUPER_ADMIN']" class="hrms-card space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Generate Legal Document Packet</h2>
            <span class="hrms-badge-green">ROLE_HR_OPS</span>
          </div>

          <form (ngSubmit)="onGenerate()" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1">Application ID</label>
                <input
                  type="text"
                  name="applicationId"
                  [(ngModel)]="applicationId"
                  required
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>

              <div class="flex items-center gap-2 pt-5">
                <input
                  id="triggerEsign"
                  type="checkbox"
                  name="triggerEsign"
                  [(ngModel)]="triggerEsign"
                  class="h-4 w-4 rounded border-slate-300"
                />
                <label for="triggerEsign" class="text-sm text-slate-700 font-medium">
                  Trigger Aadhaar / DocuSign e-Sign Workflow
                </label>
              </div>
            </div>

            <div>
              <p class="text-xs font-semibold text-slate-600 mb-2">Document Types</p>
              <div class="flex flex-wrap gap-3">
                @for (docType of docTypeOptions; track docType) {
                  <label class="inline-flex items-center gap-2 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      [checked]="selectedDocTypes().includes(docType)"
                      (change)="toggleDocType(docType)"
                    />
                    <span class="font-mono text-xs">{{ docType }}</span>
                  </label>
                }
              </div>
            </div>

            <div class="flex justify-end">
              <button
                type="submit"
                class="hrms-btn-primary text-sm"
                [disabled]="submitting() || selectedDocTypes().length === 0"
              >
                {{ submitting() ? 'Generating...' : 'Generate & Dispatch Packet' }}
              </button>
            </div>
          </form>
        </section>

        <section class="hrms-card space-y-4">
          <h2 class="text-base font-semibold text-slate-900">Document Generation Batches</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Batch ID</th>
                  <th class="px-4 py-3">Application ID</th>
                  <th class="px-4 py-3">Documents</th>
                  <th class="px-4 py-3">e-Sign</th>
                  <th class="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (batch of batches(); track batch.batchId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ batch.batchId }}</span></td>
                    <td class="px-4 py-3 font-mono text-xs">{{ batch.applicationId }}</td>
                    <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ batch.docTypes.join(', ') }}</td>
                    <td class="px-4 py-3">{{ batch.triggerEsign ? 'Enabled' : 'Disabled' }}</td>
                    <td class="px-4 py-3"><span class="hrms-badge-amber">{{ batch.status }}</span></td>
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
export class OnboardingDocsScreenComponent {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  readonly docTypeOptions = AVAILABLE_DOC_TYPES;
  readonly selectedDocTypes = signal<string[]>([...AVAILABLE_DOC_TYPES]);
  readonly submitting = signal<boolean>(false);
  readonly demoMode = signal<boolean>(false);
  readonly batches = signal<DocumentBatchRecord[]>([
    {
      batchId: 'ONB-BATCH-88',
      applicationId: 'APP-2026-001',
      docTypes: ['OFFER_LETTER', 'JOINING_LETTER', 'NDA', 'IP_ASSIGNMENT'],
      triggerEsign: true,
      status: 'GENERATING_PDF_AND_ESIGN',
    },
  ]);

  applicationId = 'APP-2026-001';
  triggerEsign = true;

  toggleDocType(docType: string): void {
    this.selectedDocTypes.update((current) =>
      current.includes(docType)
        ? current.filter((d) => d !== docType)
        : [...current, docType]
    );
  }

  async onGenerate(): Promise<void> {
    this.submitting.set(true);
    const docTypes = this.selectedDocTypes();
    const appId = this.applicationId.trim();

    try {
      const res: OnboardingDocumentGenerateResponse = await firstValueFrom(
        this.api.generateOnboardingDocuments({
          applicationId: appId,
          docTypes,
          triggerEsign: this.triggerEsign,
        })
      );
      this.batches.update((items) => [
        {
          batchId: res.batchId,
          applicationId: appId,
          docTypes,
          triggerEsign: this.triggerEsign,
          status: res.status,
        },
        ...items,
      ]);
      this.demoMode.set(false);
    } catch {
      this.demoMode.set(true);
      this.batches.update((items) => [
        {
          batchId: `ONB-BATCH-${Math.floor(10 + Math.random() * 90)}`,
          applicationId: appId,
          docTypes,
          triggerEsign: this.triggerEsign,
          status: 'GENERATING_PDF_AND_ESIGN',
        },
        ...items,
      ]);
    } finally {
      this.submitting.set(false);
    }
  }
}
