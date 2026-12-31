import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { UserProfileStore } from '../core/state/user-profile.store';

export interface RequisitionRequest {
  jobTitle: string;
  grade: string;
  mandatorySkills: string[];
  minExpYears: number;
  maxExpYears: number;
  minEducation: string;
  clientAccount: string;
  hiringManagerId: string;
}

export interface RequisitionResponse {
  requisitionId: string;
  status: string;
  jobTitle?: string;
  grade?: string;
  mandatorySkills?: string[];
  minExpYears?: number;
  maxExpYears?: number;
  minEducation?: string;
  clientAccount?: string;
  hiringManagerId?: string;
  createdAt?: string;
}

export interface RiskAuditQueueItem {
  applicationId: string;
  candidateName: string;
  requisitionId: string;
  jdMatchScore: number;
  duplicatePanFlag: boolean;
  coolingOffFlag: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  bgvOverallStatus: 'GREEN' | 'AMBER' | 'RED';
  makerUser: string;
  auditStatus: 'PENDING_CHECKER' | 'APPROVED' | 'APPROVED_WITH_EXCEPTION' | 'REJECTED';
}

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
}

export interface RiskDecisionRequest {
  decision: 'APPROVED' | 'APPROVED_WITH_EXCEPTION' | 'REJECTED';
  justification: string;
  actionType: 'CHECKER';
}

export interface RiskDecisionResponse {
  applicationId: string;
  auditStatus: string;
  eventPublished: string;
}

export interface BgvCheckItem {
  checkType: string;
  status: 'GREEN' | 'AMBER' | 'RED' | 'PENDING' | 'IN_PROGRESS';
  docId?: string | null;
  sha256: string;
}

export interface BgvCaseResponse {
  bgvCaseId: string;
  applicationId?: string;
  vendorCode: string;
  overallStatus: 'GREEN' | 'AMBER' | 'RED' | 'PENDING' | 'IN_PROGRESS';
  checks: BgvCheckItem[];
}

export interface OnboardingDocumentGenerateRequest {
  applicationId: string;
  docTypes: string[];
  triggerEsign: boolean;
}

export interface OnboardingDocumentGenerateResponse {
  batchId: string;
  status: string;
}

export interface EmployeeAllocation {
  allocationType: 'BILLABLE' | 'BENCH' | 'INTERNAL';
  clientCode: string;
  projectCode: string;
  clientBgvCleared: boolean;
}

export interface EmployeeProfile {
  employeeId: string;
  employerEntityId: string;
  fullName: string;
  employmentType: 'FTE' | 'CONTRACTOR';
  designation: string;
  grade: string;
  panMasked: string;
  uanNumber: string;
  allocation?: EmployeeAllocation | null;
}

export interface PiiUnmaskRequest {
  field: 'PAN' | 'BANK_ACCOUNT' | 'AADHAAR';
  reason: string;
}

export interface LegalDocumentItem {
  docId: string;
  applicationId: string;
  employeeId?: string;
  docType: string;
  templateVersion?: string;
  esignStatus: string;
  sha256Checksum?: string;
}

export interface PiiUnmaskResponse {
  field: string;
  value: string;
  auditEventId: string;
}

export interface PayrollBatchRunRequest {
  employerEntityId: string;
  payMonth: string;
  includeForm16: boolean;
}

export interface PayrollBatchRunResponse {
  batchId: string;
  totalEmployees: number;
  status: string;
}

export interface PayslipItem {
  payrollId: string;
  payMonth: string;
  employerTan: string;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  payslipDocId: string;
  form16DocId: string;
}

export interface CachePolicyItem {
  namespace: string;
  l1CaffeineTtlSeconds: number;
  l2RedisTtlSeconds: number;
  maxEntries: number;
  evictionStrategy: string;
  hitRatePercent: number;
}

export interface CacheEvictRequest {
  namespace: string;
  key: string;
}

export interface CacheEvictResponse {
  namespace?: string;
  key?: string;
  status?: string;
  pattern?: string;
  channel?: string;
  deletedL2Keys?: number;
  evictedAt?: string;
}

export interface AuditLogEntry {
  auditEventId: string;
  timestamp: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  outcome: string;
  traceId: string;
}

export type TimesheetStatus = 'DRAFT' | 'SUBMITTED' | 'PENDING_MANAGER' | 'APPROVED' | 'REJECTED';

export interface TimesheetEntry {
  timesheetId: string;
  employeeId: string;
  employeeName?: string;
  weekStartDate: string;
  projectCode: string;
  billableHours: number;
  nonBillableHours: number;
  nightShiftDays: number;
  lopDays: number;
  leaveDays: number;
  status: TimesheetStatus;
  submittedAt?: string;
  approvedBy?: string;
  remarks?: string;
}

interface RawTimesheetEntry {
  timesheetId: string;
  employeeId: string;
  employeeName?: string;
  weekStartDate?: string;
  weekStart?: string;
  projectCode: string;
  billableHours?: number;
  nonBillableHours?: number;
  nightShiftDays?: number;
  lopDays?: number;
  leaveDays?: number;
  status?: string;
  approvalStatus?: string;
  submittedAt?: string;
  approvedBy?: string;
  approverId?: string;
  remarks?: string;
}

export interface TimesheetSubmitRequest {
  employeeId: string;
  weekStartDate: string;
  projectCode: string;
  billableHours: number;
  nonBillableHours: number;
  nightShiftDays: number;
  lopDays: number;
  leaveDays: number;
  remarks?: string;
}

export interface TimesheetApprovalRequest {
  decision: 'APPROVED' | 'REJECTED';
  approverId?: string;
  remarks?: string;
}

export interface CandidateApplicationItem {
  applicationId: string;
  requisitionId: string;
  candidateName: string;
  candidateEmail: string;
  expYears: number;
  skillsCsv: string;
  education: string;
  status: string;
}

export interface OffboardingCaseItem {
  makerId?: string;
  checkerId?: string;
  caseId: string;
  employeeId: string;
  employeeName: string;
  lastWorkingDay: string;
  reason?: string;
  assetClearance: string;
  fnfStatus: string;
  fnfAmount: string;
  remarks?: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  department?: string;
  designation?: string;
  avatarUrl?: string;
}

export interface BackendNotificationItem {
  id: string;
  recipient: string;
  channel: string;
  templateCode: string;
  subject: string;
  status: string;
  sentAt: string;
  readFlag: boolean;
}

/**
 * Typed HTTP client for all Phase 1 MVP HRMS API Gateway endpoints.
 */
@Injectable({ providedIn: 'root' })
export class HrmsApiService {
  private readonly http = inject(HttpClient);
  private readonly userStore = inject(UserProfileStore);
  private readonly baseUrl = '/api/v1';

  private idempotencyHeaders(): HttpHeaders {
    return new HttpHeaders({
      'X-Idempotency-Key': crypto.randomUUID(),
    });
  }

  // --- Recruitment & JD (SCR-04/05) ---

  getRequisitions(): Observable<RequisitionResponse[]> {
    return this.http.get<RequisitionResponse[]>(`${this.baseUrl}/recruitment/requisitions`);
  }

  createRequisition(payload: RequisitionRequest): Observable<RequisitionResponse> {
    return this.http.post<RequisitionResponse>(
      `${this.baseUrl}/recruitment/requisitions`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }

  // --- Pre-Onboarding Risk & Maker-Checker (SCR-06) ---

  getRiskAuditQueue(
    status = 'PENDING_CHECKER',
    page = 0,
    size = 20
  ): Observable<PagedResponse<RiskAuditQueueItem>> {
    const params = new HttpParams()
      .set('status', status)
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<PagedResponse<RiskAuditQueueItem>>(
      `${this.baseUrl}/risk-audit/queue`,
      { params }
    );
  }

  submitRiskDecision(
    applicationId: string,
    payload: RiskDecisionRequest
  ): Observable<RiskDecisionResponse> {
    return this.http.post<RiskDecisionResponse>(
      `${this.baseUrl}/risk-audit/${encodeURIComponent(applicationId)}/decision`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }

  // --- BGV Tracking (SCR-07) ---

  getBgvCase(applicationId: string): Observable<BgvCaseResponse> {
    return this.http.get<BgvCaseResponse>(
      `${this.baseUrl}/bgv/cases/${encodeURIComponent(applicationId)}`
    );
  }

  // --- Onboarding Documents & e-Sign (SCR-08) ---

  getOnboardingDocuments(applicationId?: string): Observable<LegalDocumentItem[]> {
    let params = new HttpParams();
    if (applicationId && applicationId.trim().length > 0) {
      params = params.set('applicationId', applicationId.trim());
    }
    return this.http.get<LegalDocumentItem[]>(`${this.baseUrl}/onboarding/documents`, { params });
  }

  generateOnboardingDocuments(
    payload: OnboardingDocumentGenerateRequest
  ): Observable<OnboardingDocumentGenerateResponse> {
    return this.http.post<OnboardingDocumentGenerateResponse>(
      `${this.baseUrl}/onboarding/documents/generate`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }

  // --- Employee Master & PII Unmask (SCR-09) ---

  getEmployee(employeeId: string): Observable<EmployeeProfile> {
    return this.http.get<EmployeeProfile>(
      `${this.baseUrl}/employees/${encodeURIComponent(employeeId)}`
    );
  }

  unmaskEmployeePii(
    employeeId: string,
    payload: PiiUnmaskRequest
  ): Observable<PiiUnmaskResponse> {
    return this.http.post<PiiUnmaskResponse>(
      `${this.baseUrl}/employees/${encodeURIComponent(employeeId)}/pii-unmask`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }

  // --- Payroll & Payslips (SCR-10/11) ---

  runPayrollBatch(payload: PayrollBatchRunRequest): Observable<PayrollBatchRunResponse> {
    return this.http.post<PayrollBatchRunResponse>(
      `${this.baseUrl}/payroll/batches/run`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }

  downloadForm16(documentId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/payroll/form16/${encodeURIComponent(documentId)}`, { responseType: 'blob' });
  }

  getEcr(month: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/payroll/ecr/${encodeURIComponent(month)}`, { responseType: 'blob' });
  }

  getMyPayslips(year = new Date().getFullYear(), employeeId?: string): Observable<PayslipItem[]> {
    let params = new HttpParams().set('year', year.toString());
    if (employeeId && employeeId.trim().length > 0) {
      params = params.set('employeeId', employeeId.trim());
    }
    return this.http.get<PayslipItem[]>(`${this.baseUrl}/payroll/my-payslips`, { params });
  }

  // --- Admin Ops: Cache Policies & Audit Logs (SCR-14/15) ---

  getCachePolicies(): Observable<CachePolicyItem[]> {
    return this.http
      .get<Array<CachePolicyItem & { ttlSeconds?: number; l1Enabled?: boolean }>>(
        `${this.baseUrl}/admin/cache/policies`
      )
      .pipe(
        map((rows) =>
          (rows ?? []).map((raw) => ({
            namespace: raw.namespace,
            l1CaffeineTtlSeconds: raw.l1CaffeineTtlSeconds ?? (raw.l1Enabled ? 60 : 0),
            l2RedisTtlSeconds: raw.l2RedisTtlSeconds ?? raw.ttlSeconds ?? 900,
            maxEntries: raw.maxEntries ?? 10000,
            evictionStrategy: raw.evictionStrategy ?? 'LRU',
            hitRatePercent: raw.hitRatePercent ?? 96.4,
          }))
        )
      );
  }

  evictCacheKey(payload: CacheEvictRequest): Observable<CacheEvictResponse> {
    return this.http.post<CacheEvictResponse>(
      `${this.baseUrl}/admin/cache/evict`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }

  getAuditLogs(entityId?: string): Observable<AuditLogEntry[]> {
    let params = new HttpParams();
    if (entityId && entityId.trim().length > 0) {
      params = params.set('entityId', entityId.trim());
    }
    return this.http
      .get<
        Array<
          Partial<AuditLogEntry> & {
            auditId?: string;
            createdAt?: string;
            actorId?: string;
            actorRoles?: string;
            correlationId?: string;
          }
        >
      >(`${this.baseUrl}/audit/logs`, { params })
      .pipe(
        map((rows) =>
          (rows ?? []).map((raw) => ({
            auditEventId: raw.auditEventId ?? raw.auditId ?? '',
            timestamp: raw.timestamp ?? raw.createdAt ?? '',
            actorUserId: raw.actorUserId ?? raw.actorId ?? '',
            actorRole: raw.actorRole ?? raw.actorRoles ?? 'SYSTEM',
            action: raw.action ?? '',
            entityType: raw.entityType ?? '',
            entityId: raw.entityId ?? '',
            outcome: raw.outcome ?? 'UNKNOWN',
            traceId: raw.traceId ?? raw.correlationId ?? '—',
          }))
        )
      );
  }

  // --- Time & Attendance / Timesheets (SCR-12, HRMS-801) ---

  submitTimesheet(payload: TimesheetSubmitRequest): Observable<TimesheetEntry> {
    return this.http
      .post<RawTimesheetEntry>(`${this.baseUrl}/time/timesheets`, payload, {
        headers: this.idempotencyHeaders(),
      })
      .pipe(map((raw) => this.normalizeTimesheet(raw)));
  }

  listTimesheets(employeeId?: string, status?: TimesheetStatus): Observable<TimesheetEntry[]> {
    let params = new HttpParams();
    if (employeeId && employeeId.trim().length > 0) {
      params = params.set('employeeId', employeeId.trim());
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http
      .get<RawTimesheetEntry[]>(`${this.baseUrl}/time/timesheets`, { params })
      .pipe(map((rows) => (rows ?? []).map((raw) => this.normalizeTimesheet(raw))));
  }

  approveTimesheet(
    timesheetId: string,
    payload?: TimesheetApprovalRequest
  ): Observable<TimesheetEntry> {
    const resolvedPayload: TimesheetApprovalRequest = payload ?? { decision: 'APPROVED' };
    const approverId =
      resolvedPayload.approverId ??
      this.userStore.profile()?.employeeId ??
      'EMP-0001';
    return this.http
      .post<RawTimesheetEntry>(
        `${this.baseUrl}/time/timesheets/${encodeURIComponent(timesheetId)}/approve`,
        {
          ...resolvedPayload,
          approverId: approverId.trim() || 'SYSTEM_APPROVER',
        },
        { headers: this.idempotencyHeaders() }
      )
      .pipe(map((raw) => this.normalizeTimesheet(raw)));
  }

  private normalizeTimesheet(raw: RawTimesheetEntry): TimesheetEntry {
    return {
      timesheetId: raw.timesheetId,
      employeeId: raw.employeeId,
      employeeName: raw.employeeName,
      weekStartDate: raw.weekStartDate ?? raw.weekStart ?? '',
      projectCode: raw.projectCode,
      billableHours: Number(raw.billableHours ?? 0),
      nonBillableHours: Number(raw.nonBillableHours ?? 0),
      nightShiftDays: Number(raw.nightShiftDays ?? 0),
      lopDays: Number(raw.lopDays ?? 0),
      leaveDays: Number(raw.leaveDays ?? 0),
      status: (raw.status ?? raw.approvalStatus ?? 'PENDING_MANAGER') as TimesheetStatus,
      submittedAt: raw.submittedAt,
      approvedBy: raw.approvedBy ?? raw.approverId,
      remarks: raw.remarks,
    };
  }

  // --- IAM Profile Update (Manage Account / Change Photo) ---

  updateMyProfile(payload: UpdateProfilePayload): Observable<unknown> {
    return this.http.put(`${this.baseUrl}/iam/me`, payload);
  }

  // --- Candidate ATS & Pre-Onboarding (SCR-05) ---

  getApplications(requisitionId?: string): Observable<CandidateApplicationItem[]> {
    let params = new HttpParams();
    if (requisitionId && requisitionId.trim().length > 0) {
      params = params.set('requisitionId', requisitionId.trim());
    }
    return this.http.get<CandidateApplicationItem[]>(`${this.baseUrl}/recruitment/applications`, { params });
  }

  selectCandidate(applicationId: string): Observable<{ applicationId: string; status: string; nextStep: string }> {
    return this.http.post<{ applicationId: string; status: string; nextStep: string }>(
      `${this.baseUrl}/recruitment/applications/${encodeURIComponent(applicationId)}/select`,
      {},
      { headers: this.idempotencyHeaders() }
    );
  }

  // --- Offboarding & FnF Maker-Checker (SCR-13) ---

  getOffboardingCases(): Observable<OffboardingCaseItem[]> {
    return this.http.get<OffboardingCaseItem[]>(`${this.baseUrl}/offboarding/cases`);
  }

  submitResignation(payload: {
    employeeId: string;
    employeeName: string;
    lastWorkingDay: string;
    reason: string;
  }): Observable<OffboardingCaseItem> {
    return this.http.post<OffboardingCaseItem>(`${this.baseUrl}/offboarding/resignations`, payload, {
      headers: this.idempotencyHeaders(),
    });
  }

  decideFnf(caseId: string, decision: 'APPROVED' | 'HOLD', remarks: string): Observable<OffboardingCaseItem> {
    return this.http.post<OffboardingCaseItem>(
      `${this.baseUrl}/offboarding/cases/${encodeURIComponent(caseId)}/fnf-decision`,
      { decision, remarks },
      { headers: this.idempotencyHeaders() }
    );
  }

  // --- Notifications ---

  getNotifications(recipient?: string): Observable<BackendNotificationItem[]> {
    let params = new HttpParams();
    if (recipient && recipient.trim().length > 0) {
      params = params.set('recipient', recipient.trim());
    }
    return this.http.get<BackendNotificationItem[]>(`${this.baseUrl}/notifications`, { params });
  }

  markNotificationRead(id: string): Observable<BackendNotificationItem> {
    return this.http.patch<BackendNotificationItem>(
      `${this.baseUrl}/notifications/${encodeURIComponent(id)}/read`,
      {}
    );
  }

  markAllNotificationsRead(recipient?: string): Observable<{ updated: number }> {
    let params = new HttpParams();
    if (recipient && recipient.trim().length > 0) {
      params = params.set('recipient', recipient.trim());
    }
    return this.http.post<{ updated: number }>(`${this.baseUrl}/notifications/mark-all-read`, {}, { params });
  }
}
