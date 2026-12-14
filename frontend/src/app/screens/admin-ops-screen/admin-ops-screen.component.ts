import { KeycloakAuthService } from '../../core/auth/keycloak-auth.service';
import { csvCell, downloadFile } from '../../shared/download';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UserProfileStore } from '../../core/state/user-profile.store';
import {
  AuditLogEntry,
  CachePolicyItem,
  HrmsApiService,
} from '../../features/hrms-api.service';
import { HasRoleDirective } from '../../shared/directives/has-role.directive';

const DEMO_CACHE_POLICIES: CachePolicyItem[] = [
  {
    namespace: 'emp-profile',
    l1CaffeineTtlSeconds: 60,
    l2RedisTtlSeconds: 900,
    maxEntries: 50000,
    evictionStrategy: 'REDIS_PUBSUB_BROADCAST',
    hitRatePercent: 96.4,
  },
  {
    namespace: 'rbac-permissions',
    l1CaffeineTtlSeconds: 120,
    l2RedisTtlSeconds: 1800,
    maxEntries: 10000,
    evictionStrategy: 'REDIS_PUBSUB_BROADCAST',
    hitRatePercent: 99.1,
  },
];

const DEMO_AUDIT_LOGS: AuditLogEntry[] = [
  {
    auditEventId: 'evt-9910b2',
    timestamp: '2026-11-30T17:35:00Z',
    actorUserId: 'USR-1004',
    actorRole: 'ROLE_RISK_AUDITOR',
    action: 'CHECKER_APPROVED_WITH_EXCEPTION',
    entityType: 'APPLICATION',
    entityId: 'APP-2026-002',
    outcome: 'SUCCESS',
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
  },
  {
    auditEventId: 'evt-9910a9',
    timestamp: '2026-11-30T17:20:12Z',
    actorUserId: 'USR-1002',
    actorRole: 'ROLE_HR_OPS',
    action: 'PII_UNMASK_PAN',
    entityType: 'EMPLOYEE',
    entityId: 'EMP1001',
    outcome: 'SUCCESS',
    traceId: '7ac12f3577b34da6a3ce929d0e0e1120',
  },
];

/**
 * SCR-14 / SCR-15: Redis Cache Policy Console & Immutable Audit Log Viewer (`/admin/ops`).
 */
@Component({
  selector: 'app-admin-ops-screen',
  standalone: true,
  imports: [FormsModule, RouterLink, HasRoleDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface">
      <header class="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between">
        <div class="flex items-center gap-3">
          <a [routerLink]="userStore.defaultDashboardRoute()" class="hrms-btn-secondary text-xs">
            ← Dashboard
          </a>
          <div>
            <h1 class="text-lg font-semibold text-slate-900">Cache Governance &amp; Audit Logs</h1>
            <p class="text-xs text-slate-500 font-mono">
              SCR-14 / SCR-15 · cache-management-service &amp; audit-log-service
            </p>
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
        @if (evictNotice()) {
          <div class="hrms-card border-l-4 border-l-primary py-3 px-4 text-sm text-slate-800">
            {{ evictNotice() }}
          </div>
        }

        @if (cacheView) {
        <section *appHasRole="['ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD']" class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <h2 class="text-base font-semibold text-slate-900">Redis + L1 Caffeine Cache Policies</h2>
            <button type="button" class="hrms-btn-secondary text-xs" (click)="refreshRoles()">Refresh My Keycloak Roles</button>
            <button type="button" class="hrms-btn-secondary text-xs" [disabled]="cacheDemoMode()" (click)="evictAll()">Broadcast Evict All</button>
            <button type="button" class="hrms-btn-secondary text-xs" (click)="loadCachePolicies()">
              Refresh Policies
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Namespace</th>
                  <th class="px-4 py-3">L1 TTL (s)</th>
                  <th class="px-4 py-3">L2 Redis TTL (s)</th>
                  <th class="px-4 py-3">Max Entries</th>
                  <th class="px-4 py-3">Hit Rate</th>
                  <th class="px-4 py-3">Evict Key</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (policy of cachePolicies(); track policy.namespace) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ policy.namespace }}</span></td>
                    <td class="px-4 py-3 font-mono text-xs">{{ policy.l1CaffeineTtlSeconds }}s</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ policy.l2RedisTtlSeconds }}s</td>
                    <td class="px-4 py-3">{{ policy.maxEntries }}</td>
                    <td class="px-4 py-3">
                      <span class="hrms-badge-green">{{ policy.hitRatePercent }}%</span>
                    </td>
                    <td class="px-4 py-3">
                      <button
                        type="button"
                        class="hrms-btn-danger text-xs px-2.5 py-1"
                        (click)="onEvictNamespace(policy.namespace)"
                      >
                        Broadcast Evict
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        } @else {
        <section class="hrms-card space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <h2 class="text-base font-semibold text-slate-900">Immutable Compliance Audit Logs</h2>
            <div class="flex flex-wrap items-center gap-2">
              <input
                type="text"
                [(ngModel)]="entityFilter"
                placeholder="Filter by Entity ID (e.g. APP-2026-002)"
                class="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
              />
              <button type="button" class="hrms-btn-secondary text-xs" [disabled]="auditDemoMode() || !auditLogs().length" (click)="exportAudit()">Export Compliance CSV</button>
              <button type="button" class="hrms-btn-primary text-xs" (click)="loadAuditLogs()">
                Filter Logs
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead class="hrms-table-header">
                <tr>
                  <th class="px-4 py-3">Event ID</th>
                  <th class="px-4 py-3">Timestamp</th>
                  <th class="px-4 py-3">Actor</th>
                  <th class="px-4 py-3">Action</th>
                  <th class="px-4 py-3">Entity</th>
                  <th class="px-4 py-3">Outcome</th>
                  <th class="px-4 py-3">Trace ID</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-sm">
                @for (log of auditLogs(); track log.auditEventId) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3"><span class="hrms-mono-id">{{ log.auditEventId }}</span></td>
                    <td class="px-4 py-3 font-mono text-xs text-slate-600">{{ log.timestamp }}</td>
                    <td class="px-4 py-3">
                      <span class="font-mono text-xs">{{ log.actorUserId }}</span>
                      <span class="block text-xs text-slate-500">{{ log.actorRole }}</span>
                    </td>
                    <td class="px-4 py-3 font-medium text-slate-900">{{ log.action }}</td>
                    <td class="px-4 py-3 font-mono text-xs">
                      {{ log.entityType }} · {{ log.entityId }}
                    </td>
                    <td class="px-4 py-3">
                      <span [class]="log.outcome === 'SUCCESS' ? 'hrms-badge-green' : 'hrms-badge-red'">
                        {{ log.outcome }}
                      </span>
                    </td>
                    <td class="px-4 py-3 font-mono text-xs text-slate-500">{{ log.traceId }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-4 py-6 text-center text-slate-500">
                      No audit log entries match the filter.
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
export class AdminOpsScreenComponent implements OnInit {
  readonly userStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  entityFilter = '';
  readonly cachePolicies = signal<CachePolicyItem[]>([]);
  readonly auditLogs = signal<AuditLogEntry[]>([]);
  readonly cacheDemoMode = signal<boolean>(false);
  readonly auditDemoMode = signal<boolean>(false);
  readonly demoMode = computed(() => this.cacheDemoMode() || this.auditDemoMode());
  readonly evictNotice = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly cacheView = inject(ActivatedRoute).snapshot.routeConfig?.path === 'admin/cache';

  ngOnInit(): void {
    if (this.cacheView) void this.loadCachePolicies();
    else void this.loadAuditLogs();
  }

  exportAudit(): void {
    const columns: (keyof AuditLogEntry)[] = [
      'auditEventId', 'timestamp', 'actorUserId', 'actorRole', 'action', 'entityType', 'entityId', 'outcome', 'traceId'
    ];
    const rows = this.auditLogs().map(log => columns.map(key => csvCell(log[key])).join(','));
    const csv = [columns.join(','), ...rows].join('\r\n');
    downloadFile(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'audit-logs.csv');
  }

  private readonly auth = inject(KeycloakAuthService);

  async refreshRoles(): Promise<void> {
    this.errorMessage.set(null);
    this.evictNotice.set(null);
    try {
      if (!await this.auth.silentRefresh()) throw new Error();
      const profile = await this.userStore.loadProfile();
      if (!profile.rbacRoles.includes('ROLE_SUPER_ADMIN')) {
        window.location.replace(this.userStore.defaultDashboardRoute());
        return;
      }
      this.evictNotice.set('Current account roles refreshed from Keycloak.');
    } catch {
      this.errorMessage.set('Role refresh failed. Sign in again.');
    }
  }

  evictAll(): void {
    if (window.confirm('Evict all HRMS cache namespaces across all tenants and environments on this Redis server?')) {
      void this.onEvictNamespace('*');
    }
  }

  async loadCachePolicies(): Promise<void> {
    this.errorMessage.set(null);
    try {
      const policies = await firstValueFrom(this.api.getCachePolicies());
      this.cachePolicies.set(policies);
      this.cacheDemoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.cachePolicies.set(DEMO_CACHE_POLICIES);
        this.cacheDemoMode.set(true);
      } else {
        this.cachePolicies.set([]);
        this.cacheDemoMode.set(false);
        this.errorMessage.set(this.extractHttpError(err));
      }
    }
  }

  async onEvictNamespace(namespace: string): Promise<void> {
    this.errorMessage.set(null);
    this.evictNotice.set(null);
    try {
      const res = await firstValueFrom(this.api.evictCacheKey({ namespace, key: '*' }));
      const resolvedNamespace = res.namespace ?? namespace;
      const resolvedStatus = res.status ?? 'BROADCASTED';
      this.evictNotice.set(`Eviction broadcasted for ${resolvedNamespace} (${resolvedStatus}).`);
      this.cacheDemoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        this.cacheDemoMode.set(true);
        this.evictNotice.set(`Demo Mode: Redis Pub/Sub eviction simulated for ${namespace}.`);
      } else {
        this.cacheDemoMode.set(false);
        this.evictNotice.set(null);
        this.errorMessage.set(this.extractHttpError(err));
      }
    }
  }

  async loadAuditLogs(): Promise<void> {
    const filter = this.entityFilter.trim();
    this.errorMessage.set(null);
    try {
      const logs = await firstValueFrom(this.api.getAuditLogs(filter || undefined));
      this.auditLogs.set(logs);
      this.auditDemoMode.set(false);
    } catch (err) {
      if (this.isBackendOffline(err)) {
        const filtered = filter
          ? DEMO_AUDIT_LOGS.filter((entry) =>
              entry.entityId.toLowerCase().includes(filter.toLowerCase())
            )
          : DEMO_AUDIT_LOGS;
        this.auditLogs.set(filtered);
        this.auditDemoMode.set(true);
      } else {
        this.auditLogs.set([]);
        this.auditDemoMode.set(false);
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
}
