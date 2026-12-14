import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { PdfGeneratorService } from '../../core/services/pdf-generator.service';
import { NotificationStore } from '../../core/state/notification.store';
import { UserProfileStore } from '../../core/state/user-profile.store';
import {
  HrmsApiService,
  LegalDocumentItem,
  OnboardingDocumentGenerateResponse,
} from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

interface DocumentBatchRecord {
  batchId: string;
  applicationId: string;
  candidateName: string;
  roleTitle: string;
  entityName: string;
  ctc: string;
  joiningDate: string;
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

const DEMO_BATCHES: DocumentBatchRecord[] = [
  {
    batchId: 'ONB-BATCH-88',
    applicationId: 'APP-2026-001',
    candidateName: 'Aarav Sharma',
    roleTitle: 'Senior Java / Spring Boot Engineer',
    entityName: 'NexaTech Cloud Systems Pvt. Ltd.',
    ctc: 'INR 27.5 LPA',
    joiningDate: '2027-01-11',
    docTypes: ['OFFER_LETTER', 'JOINING_LETTER', 'APPOINTMENT_LETTER', 'NDA'],
    triggerEsign: true,
    status: 'GENERATING_PDF_AND_ESIGN',
  },
];

/**
 * SCR-08: Offer, Appointment & e-Sign Vault (`/onboarding/documents`).
 */
@Component({
  selector: 'app-onboarding-docs-screen',
  standalone: true,
  imports: [FormsModule, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-slate-500 font-mono">SCR-08 · onboarding-docs-service · Pure-TS PDF 1.4 Generator</p>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </div>

      @if (errorMessage()) {
        <div class="hrms-card border-l-4 border-l-red-600 bg-red-50/40 py-3 px-4 text-sm text-[#B91C1C]">
          {{ errorMessage() }}
        </div>
      }

      <section
        *appHasRole="['ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN']"
        class="hrms-card space-y-4"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-slate-900">Generate Legal Document Packet &amp; Letters</h2>
          <span class="hrms-badge-green">HR &amp; OPS</span>
        </div>

        <form (ngSubmit)="onGenerate()" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Candidate Name</label>
              <input
                type="text"
                name="candidateName"
                [(ngModel)]="candidateName"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Designation / Role</label>
              <input
                type="text"
                name="roleTitle"
                [(ngModel)]="roleTitle"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Employer Entity</label>
              <input
                type="text"
                name="entityName"
                [(ngModel)]="entityName"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Annual CTC</label>
              <input
                type="text"
                name="ctc"
                [(ngModel)]="ctc"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Joining Date</label>
              <input
                type="date"
                name="joiningDate"
                [(ngModel)]="joiningDate"
                required
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex flex-wrap gap-2">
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

            <label class="inline-flex items-center gap-2 text-sm text-slate-700 font-medium">
              <input
                id="triggerEsign"
                type="checkbox"
                name="triggerEsign"
                [(ngModel)]="triggerEsign"
                class="h-4 w-4 rounded border-slate-300"
              />
              <span>Trigger Aadhaar / DocuSign e-Sign</span>
            </label>
          </div>

          <div class="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              id="btn-generate-offer-pdf"
              class="hrms-btn-secondary text-xs"
              (click)="downloadLetterPdf('OFFER_LETTER')"
            >
              Generate &amp; Download Offer Letter PDF
            </button>
            <button
              type="button"
              id="btn-generate-appointment-pdf"
              class="hrms-btn-secondary text-xs"
              (click)="downloadLetterPdf('APPOINTMENT_LETTER')"
            >
              Generate &amp; Download Appointment Letter PDF
            </button>
            <button
              type="submit"
              class="hrms-btn-primary text-xs"
              [disabled]="submitting() || selectedDocTypes().length === 0"
            >
              {{ submitting() ? 'Generating...' : 'Generate & Dispatch Packet' }}
            </button>
          </div>
        </form>
      </section>

      <section class="hrms-card space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Document Generation Batches &amp; PDF Downloads</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="hrms-table-header">
              <tr>
                <th class="px-4 py-3">Batch ID</th>
                <th class="px-4 py-3">Application &amp; Candidate</th>
                <th class="px-4 py-3">Documents</th>
                <th class="px-4 py-3">e-Sign</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3 text-right">PDF Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 text-sm">
              @for (batch of batches(); track batch.batchId) {
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-3"><span class="hrms-mono-id">{{ batch.batchId }}</span></td>
                  <td class="px-4 py-3">
                    <div class="font-medium text-slate-900">{{ batch.candidateName }}</div>
                    <div class="font-mono text-xs text-slate-500">{{ batch.applicationId }}</div>
                  </td>
                  <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ batch.docTypes.join(', ') }}</td>
                  <td class="px-4 py-3">{{ batch.triggerEsign ? 'Enabled' : 'Disabled' }}</td>
                  <td class="px-4 py-3"><span class="hrms-badge-amber">{{ batch.status }}</span></td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        class="px-2.5 py-1 text-xs font-semibold rounded bg-[#1E3A8A] text-white hover:bg-[#1D4ED8]"
                        (click)="downloadBatchPdf(batch, 'OFFER_LETTER')"
                      >
                        Offer PDF
                      </button>
                      <button
                        type="button"
                        class="px-2.5 py-1 text-xs font-semibold rounded bg-[#DBEAFE] text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white"
                        (click)="downloadBatchPdf(batch, 'APPOINTMENT_LETTER')"
                      >
                        Appointment PDF
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-4 py-8 text-center text-sm text-slate-500">
                    No onboarding document batches generated yet.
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
export class OnboardingDocsScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);
  private readonly pdfService = inject(PdfGeneratorService);
  private readonly notifStore = inject(NotificationStore);

  readonly docTypeOptions = AVAILABLE_DOC_TYPES;
  readonly selectedDocTypes = signal<string[]>([...AVAILABLE_DOC_TYPES]);
  readonly submitting = signal<boolean>(false);
  readonly demoMode = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly batches = signal<DocumentBatchRecord[]>([]);

  applicationId = 'APP-2026-001';
  candidateName = 'Aarav Sharma';
  roleTitle = 'Senior Java / Spring Boot Engineer';
  entityName = 'NexaTech Cloud Systems Pvt. Ltd.';
  ctc = 'INR 27.5 LPA';
  joiningDate = '2027-01-11';
  triggerEsign = true;

  async ngOnInit(): Promise<void> {
    this.errorMessage.set(null);
    try {
      const docs = await firstValueFrom(this.api.getOnboardingDocuments());
      this.batches.set(this.groupDocumentsByApplication(docs));
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.batches.set(DEMO_BATCHES);
      } else {
        this.demoMode.set(false);
        this.batches.set([]);
        this.errorMessage.set(this.extractHttpError(err));
      }
    }
  }

  private groupDocumentsByApplication(docs: LegalDocumentItem[]): DocumentBatchRecord[] {
    const byApp = new Map<string, LegalDocumentItem[]>();
    for (const doc of docs) {
      const list = byApp.get(doc.applicationId) ?? [];
      list.push(doc);
      byApp.set(doc.applicationId, list);
    }
    return Array.from(byApp.entries()).map(([appId, appDocs], idx) => ({
      batchId: `ONB-${appId}`,
      applicationId: appId,
      candidateName: appDocs[0]?.employeeId || appId,
      roleTitle: 'Onboarding Candidate',
      entityName: this.entityName,
      ctc: this.ctc,
      joiningDate: this.joiningDate,
      docTypes: appDocs.map((d) => d.docType),
      triggerEsign: appDocs.some((d) => d.esignStatus !== 'NOT_REQUIRED'),
      status: appDocs[0]?.esignStatus ?? `BATCH_${idx + 1}`,
    }));
  }

  toggleDocType(docType: string): void {
    this.selectedDocTypes.update((current) =>
      current.includes(docType)
        ? current.filter((d) => d !== docType)
        : [...current, docType]
    );
  }

  downloadLetterPdf(docType: 'OFFER_LETTER' | 'APPOINTMENT_LETTER'): void {
    const params = {
      candidateName: this.candidateName.trim() || 'Candidate',
      candidateId: this.applicationId.trim() || 'APP-2026-001',
      role: this.roleTitle.trim() || 'Software Engineer',
      department: 'Product Engineering',
      entityName: this.entityName.trim() || 'NexaTech Cloud Systems Pvt. Ltd.',
      ctc: this.ctc.trim() || 'INR 24.0 LPA',
      joiningDate: this.joiningDate || '2027-01-11',
    };
    const result =
      docType === 'APPOINTMENT_LETTER'
        ? this.pdfService.generateAppointmentLetterPdf(params)
        : this.pdfService.generateOfferLetterPdf(params);

    this.pdfService.downloadPdf(result.filename, result.bytes);

    const label = docType === 'APPOINTMENT_LETTER' ? 'Appointment Letter' : 'Offer Letter';
    this.notifStore.push(
      `${label} PDF Generated`,
      `Generated & downloaded ${result.filename} for ${params.candidateName}.`,
      'SCR-08',
      `[HRMS Portal] ${label} PDF Generated: ${params.candidateName}`
    );
  }

  downloadBatchPdf(batch: DocumentBatchRecord, docType: 'OFFER_LETTER' | 'APPOINTMENT_LETTER'): void {
    const params = {
      candidateName: batch.candidateName,
      candidateId: batch.applicationId,
      role: batch.roleTitle,
      department: 'Product Engineering',
      entityName: batch.entityName,
      ctc: batch.ctc,
      joiningDate: batch.joiningDate,
    };
    const result =
      docType === 'APPOINTMENT_LETTER'
        ? this.pdfService.generateAppointmentLetterPdf(params)
        : this.pdfService.generateOfferLetterPdf(params);

    this.pdfService.downloadPdf(result.filename, result.bytes);

    const label = docType === 'APPOINTMENT_LETTER' ? 'Appointment Letter' : 'Offer Letter';
    this.notifStore.push(
      `${label} PDF Downloaded`,
      `Downloaded ${result.filename} from batch ${batch.batchId}.`,
      'SCR-08',
      `[HRMS Portal] ${label} Downloaded: ${batch.batchId}`
    );
  }

  async onGenerate(): Promise<void> {
    this.submitting.set(true);
    this.errorMessage.set(null);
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
          candidateName: this.candidateName,
          roleTitle: this.roleTitle,
          entityName: this.entityName,
          ctc: this.ctc,
          joiningDate: this.joiningDate,
          docTypes,
          triggerEsign: this.triggerEsign,
          status: res.status,
        },
        ...items,
      ]);
      this.demoMode.set(false);
      this.notifStore.push(
        'Document Packet Dispatched',
        `Generated ${docTypes.length} onboarding documents for ${this.candidateName}.`,
        'SCR-08',
        `[HRMS Portal] Onboarding Packet Dispatched: ${appId}`
      );
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.batches.update((items) => [
          {
            batchId: `ONB-BATCH-${Math.floor(10 + Math.random() * 90)}`,
            applicationId: appId,
            candidateName: this.candidateName,
            roleTitle: this.roleTitle,
            entityName: this.entityName,
            ctc: this.ctc,
            joiningDate: this.joiningDate,
            docTypes,
            triggerEsign: this.triggerEsign,
            status: 'GENERATING_PDF_AND_ESIGN',
          },
          ...items,
        ]);
        this.notifStore.push(
          'Document Packet Dispatched',
          `Generated ${docTypes.length} onboarding documents for ${this.candidateName}.`,
          'SCR-08',
          `[HRMS Portal] Onboarding Packet Dispatched: ${appId}`
        );
      } else {
        this.demoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err));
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
