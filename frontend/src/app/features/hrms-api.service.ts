import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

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
  status: 'GREEN' | 'AMBER' | 'RED';
  docId: string;
  sha256: string;
}

export interface BgvCaseResponse {
  bgvCaseId: string;
  applicationId?: string;
  vendorCode: string;
  overallStatus: 'GREEN' | 'AMBER' | 'RED';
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
  allocation: EmployeeAllocation;
}

export interface PiiUnmaskRequest {
  field: 'PAN' | 'BANK_ACCOUNT' | 'AADHAAR';
  reason: string;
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
  namespace: string;
  key: string;
  status: string;
}

export interface AuditLogEntry {
  auditEventId: string;
  timestamp: string;
  actorUserId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  outcome: 'SUCCESS' | 'DENIED';
  traceId: string;
}

export type TimesheetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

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
  remarks?: string;
}

/**
 * Typed HTTP client for all Phase 1 MVP HRMS API Gateway endpoints.
 */
@Injectable({ providedIn: 'root' })
export class HrmsApiService {
  private readonly http = inject(HttpClient);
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

  getMyPayslips(year = new Date().getFullYear()): Observable<PayslipItem[]> {
    const params = new HttpParams().set('year', year.toString());
    return this.http.get<PayslipItem[]>(`${this.baseUrl}/payroll/my-payslips`, { params });
  }

  // --- Admin Ops: Cache Policies & Audit Logs (SCR-14/15) ---

  getCachePolicies(): Observable<CachePolicyItem[]> {
    return this.http.get<CachePolicyItem[]>(`${this.baseUrl}/admin/cache/policies`);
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
    return this.http.get<AuditLogEntry[]>(`${this.baseUrl}/audit/logs`, { params });
  }

  // --- Time & Attendance / Timesheets (SCR-12, HRMS-801) ---

  submitTimesheet(payload: TimesheetSubmitRequest): Observable<TimesheetEntry> {
    return this.http.post<TimesheetEntry>(`${this.baseUrl}/time/timesheets`, payload, {
      headers: this.idempotencyHeaders(),
    });
  }

  listTimesheets(employeeId?: string, status?: TimesheetStatus): Observable<TimesheetEntry[]> {
    let params = new HttpParams();
    if (employeeId && employeeId.trim().length > 0) {
      params = params.set('employeeId', employeeId.trim());
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<TimesheetEntry[]>(`${this.baseUrl}/time/timesheets`, { params });
  }

  approveTimesheet(
    timesheetId: string,
    payload: TimesheetApprovalRequest = { decision: 'APPROVED' }
  ): Observable<TimesheetEntry> {
    return this.http.post<TimesheetEntry>(
      `${this.baseUrl}/time/timesheets/${encodeURIComponent(timesheetId)}/approve`,
      payload,
      { headers: this.idempotencyHeaders() }
    );
  }
}
