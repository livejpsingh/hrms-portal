import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import { HrmsApiService, RiskAuditQueueItem } from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_RISK_QUEUE: RiskAuditQueueItem[] = [
  {
    applicationId: 'APP-2026-002',
    candidateName: 'Meera Krishnan',
    requisitionId: 'REQ-JD-002',
    jdMatchScore: 74,
    duplicatePanFlag: false,
    coolingOffFlag: false,
    riskLevel: 'MEDIUM',
    bgvOverallStatus: 'AMBER',
    makerUser: 'USR-1003',
    auditStatus: 'PENDING_CHECKER',
  },
  {
    applicationId: 'APP-2026-005',
    candidateName: 'Rohan Deshmukh',
    requisitionId: 'REQ-JD-001',
    jdMatchScore: 58,
    duplicatePanFlag: true,
    coolingOffFlag: false,
    riskLevel: 'HIGH',
    bgvOverallStatus: 'RED',
    makerUser: 'USR-1003',
    auditStatus: 'PENDING_CHECKER',
  },
];

/**
 * SCR-06: Pre-Onboarding Risk, JD Match & Maker-Checker Queue (`/risk-audit/queue`).
 */
@Component({
  selector: 'app-risk-audit-screen',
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
            <h1 class="text-lg font-semibold text-slate-900">Pre-Onboarding Risk &amp; Maker-Checker</h1>
            <p class="text-xs text-slate-500 font-mono">SCR-06 · risk-audit-service</p>
          </div>
        </div>
        @if (demoMode()) {
          <span class="hrms-badge-amber">DEMO DATA (BACKEND OFFLINE)</span>
        }
      </header>

      <main class="max-w-7xl mx-auto px-6 py-8 space-y-6">
        @if (errorNotice()) {
          <div class="hrms-card border-l-4 border-l-red-600 bg-red-50/40 py-3 px-4 text-sm text-[#B91C1C]">
            {{ errorNotice() }}
          </div>
        }
        @if (actionNotice()) {
          <div class="hrms-card border-l-4 border-l-primary py-3 px-4 text-sm text-slate-800">
            {{ actionNotice() }}
          </div>
        }

        <section class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <h2 class="text-base font-semibold text-slate-900">4-Eyes Verification Queue</h2>
            <div class="flex items-center gap-3">
              <input
                type="text"
                [(ngModel)]="justificationText"
                placeholder="Checker justification / audit remarks..."
                class="w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button type="button" class="hrms-btn-secondary text-xs" (click)="loadQueue()">
                Refresh Queue
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Application ID</th>
                  <th class="px-4 py-3">Candidate</th>
                  <th class="px-4 py-3">JD Match</th>
                  <th class="px-4 py-3">Risk Level</th>
                  <th class="px-4 py-3">BGV</th>
                  <th class="px-4 py-3">Flags</th>
                  <th class="px-4 py-3">Status</th>
                  <th class="px-4 py-3">Checker Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (item of queue(); track item.applicationId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ item.applicationId }}</span></td>
                    <td class="px-4 py-3">
                      <p class="font-medium text-slate-900">{{ item.candidateName }}</p>
                      <p class="text-xs text-slate-500 font-mono">{{ item.requisitionId }} · Maker {{ item.makerUser }}</p>
                    </td>
                    <td class="px-4 py-3 font-semibold">{{ item.jdMatchScore }}%</td>
                    <td class="px-4 py-3">
                      <span [class]="riskBadgeClass(item.riskLevel)">{{ item.riskLevel }}</span>
                    </td>
                    <td class="px-4 py-3">
                      <span [class]="bgvBadgeClass(item.bgvOverallStatus)">{{ item.bgvOverallStatus }}</span>
                    </td>
                    <td class="px-4 py-3 text-xs text-slate-600">
                      @if (item.duplicatePanFlag) {
                        <span class="hrms-badge-red mr-1">DUP PAN</span>
                      }
                      @if (item.coolingOffFlag) {
                        <span class="hrms-badge-amber">COOLING OFF</span>
                      }
                      @if (!item.duplicatePanFlag && !item.coolingOffFlag) {
                        <span class="text-slate-400">None</span>
                      }
                    </td>
                    <td class="px-4 py-3">
                      <span [class]="statusBadgeClass(item.auditStatus)">{{ item.auditStatus }}</span>
                    </td>
                    <td class="px-4 py-3">
                      <div *appHasRole="['ROLE_RISK_AUDITOR', 'ROLE_SUPER_ADMIN']" class="flex flex-wrap gap-2">
                        <button
                          type="button"
                          class="hrms-btn-primary text-xs px-2.5 py-1"
                          [disabled]="item.auditStatus !== 'PENDING_CHECKER'"
                          (click)="decide(item, 'APPROVED')"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          class="hrms-btn-secondary text-xs px-2.5 py-1"
                          [disabled]="item.auditStatus !== 'PENDING_CHECKER'"
                          (click)="decide(item, 'APPROVED_WITH_EXCEPTION')"
                        >
                          Exception
                        </button>
                        <button
                          type="button"
                          class="hrms-btn-danger text-xs px-2.5 py-1"
                          [disabled]="item.auditStatus !== 'PENDING_CHECKER'"
                          (click)="decide(item, 'REJECTED')"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="px-4 py-6 text-center text-slate-500">
                      No risk audit items in queue.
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
export class RiskAuditScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  readonly queue = signal<RiskAuditQueueItem[]>([]);
  readonly demoMode = signal<boolean>(false);
  readonly actionNotice = signal<string | null>(null);
  readonly errorNotice = signal<string | null>(null);
  justificationText = '74% JD match acceptable; 6 yrs Angular experience verified via BGV.';

  ngOnInit(): void {
    void this.loadQueue();
  }

  async loadQueue(): Promise<void> {
    this.errorNotice.set(null);
    try {
      const response = await firstValueFrom(this.api.getRiskAuditQueue('PENDING_CHECKER', 0, 20));
      this.queue.set(response.content);
      this.demoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.queue.set(DEMO_RISK_QUEUE);
        this.demoMode.set(true);
      } else {
        this.queue.set([]);
        this.demoMode.set(false);
        this.errorNotice.set(
          this.extractHttpError(err, 'Failed to load risk audit queue.')
        );
      }
    }
  }

  async decide(
    item: RiskAuditQueueItem,
    decision: 'APPROVED' | 'APPROVED_WITH_EXCEPTION' | 'REJECTED'
  ): Promise<void> {
    const justification =
      this.justificationText.trim() || `Checker decision ${decision} recorded.`;
    this.actionNotice.set(null);
    this.errorNotice.set(null);

    try {
      const res = await firstValueFrom(
        this.api.submitRiskDecision(item.applicationId, {
          decision,
          justification,
          actionType: 'CHECKER',
        })
      );
      this.demoMode.set(false);
      this.queue.update((rows) =>
        rows.map((r) =>
          r.applicationId === item.applicationId
            ? { ...r, auditStatus: decision }
            : r
        )
      );
      this.actionNotice.set(
        `Decision ${res.auditStatus} recorded for ${res.applicationId} (event: ${res.eventPublished}).`
      );
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.demoMode.set(true);
        this.queue.update((rows) =>
          rows.map((r) =>
            r.applicationId === item.applicationId
              ? { ...r, auditStatus: decision }
              : r
          )
        );
        this.actionNotice.set(
          `Demo Mode: Checker decision ${decision} applied to ${item.applicationId}.`
        );
      } else {
        this.demoMode.set(false);
        this.errorNotice.set(
          this.extractHttpError(err, `Failed to record decision ${decision} for ${item.applicationId}.`)
        );
      }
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

  riskBadgeClass(level: RiskAuditQueueItem['riskLevel']): string {
    if (level === 'HIGH') return 'hrms-badge-red';
    if (level === 'MEDIUM') return 'hrms-badge-amber';
    return 'hrms-badge-green';
  }

  bgvBadgeClass(status: RiskAuditQueueItem['bgvOverallStatus']): string {
    if (status === 'RED') return 'hrms-badge-red';
    if (status === 'AMBER') return 'hrms-badge-amber';
    return 'hrms-badge-green';
  }

  statusBadgeClass(status: RiskAuditQueueItem['auditStatus']): string {
    if (status === 'REJECTED') return 'hrms-badge-red';
    if (status === 'PENDING_CHECKER') return 'hrms-badge-amber';
    return 'hrms-badge-green';
  }
}
