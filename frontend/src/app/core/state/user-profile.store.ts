import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { isQuickLoginEnabled } from '../auth/quick-login.util';

export type HrmsRole =
  | 'ROLE_EMPLOYEE'
  | 'ROLE_MANAGER'
  | 'ROLE_PRODUCT_MANAGER'
  | 'ROLE_HR_RECRUITER'
  | 'ROLE_RISK_AUDITOR'
  | 'ROLE_HR_OPS'
  | 'ROLE_HR_HEAD'
  | 'ROLE_VP_HEAD'
  | 'ROLE_FINANCE'
  | 'ROLE_PAYROLL_ADMIN'
  | 'ROLE_SUPER_ADMIN';

export interface UserProfile {
  userId: string;
  employeeId: string;
  fullName: string;
  email: string;
  employerEntityId: string;
  employerEntityName: string;
  department: string;
  designation: string;
  avatarUrl?: string;
  rbacRoles: HrmsRole[];
  permissions: string[];
}

const EMPLOYER_ENTITY_NAMES: Record<string, string> = {
  'ENT-01': 'NexaTech Cloud Systems Pvt. Ltd.',
  'ENT-02': 'NexaTech Digital Solutions LLP',
};

const ADMIN_OPS_ROLES: ReadonlySet<HrmsRole> = new Set<HrmsRole>([
  'ROLE_HR_RECRUITER',
  'ROLE_RISK_AUDITOR',
  'ROLE_HR_OPS',
  'ROLE_HR_HEAD',
  'ROLE_VP_HEAD',
  'ROLE_FINANCE',
  'ROLE_PAYROLL_ADMIN',
  'ROLE_SUPER_ADMIN',
]);

const ROLE_SWITCHER_ROLES: ReadonlySet<HrmsRole> = new Set<HrmsRole>([
  'ROLE_SUPER_ADMIN',
  'ROLE_HR_HEAD',
  'ROLE_VP_HEAD',
]);

/**
 * Signal-based store for the authenticated user's profile, avatar, and RBAC roles,
 * hydrated from `GET /api/v1/iam/me`.
 */
@Injectable({ providedIn: 'root' })
export class UserProfileStore {
  private readonly http = inject(HttpClient);

  readonly #profile = signal<UserProfile | null>(null);
  readonly #loading = signal<boolean>(false);
  readonly #error = signal<string | null>(null);
  readonly #previewRole = signal<HrmsRole | null>(null);

  readonly profile = this.#profile.asReadonly();
  readonly loading = this.#loading.asReadonly();
  readonly error = this.#error.asReadonly();
  readonly previewRole = this.#previewRole.asReadonly();

  readonly isLoaded = computed(() => this.#profile() !== null);
  readonly roles = computed<HrmsRole[]>(() => this.#profile()?.rbacRoles ?? []);

  readonly canSwitchRoles = computed(() =>
    this.roles().some((role) => ROLE_SWITCHER_ROLES.has(role))
  );

  readonly effectiveRoles = computed<HrmsRole[]>(() => {
    const preview = this.#previewRole();
    if (preview && this.canSwitchRoles()) {
      return [preview];
    }
    return this.roles();
  });

  readonly isAdminOrOps = computed(() =>
    this.effectiveRoles().some((role) => ADMIN_OPS_ROLES.has(role))
  );

  readonly defaultDashboardRoute = computed(() =>
    this.isAdminOrOps() ? '/dashboard/admin' : '/dashboard/user'
  );

  constructor() {
    if (isQuickLoginEnabled() && typeof sessionStorage !== 'undefined') {
      const savedRole = sessionStorage.getItem('hrms_demo_role') as HrmsRole | null;
      if (savedRole) {
        this.loadDemoProfile(savedRole);
      }
    }
  }

  /**
   * Hydrates the store from the IAM `/api/v1/iam/me` endpoint.
   */
  async loadProfile(): Promise<UserProfile> {
    this.#loading.set(true);
    this.#error.set(null);

    try {
      const raw = await firstValueFrom(
        this.http.get<UserProfile & { roles?: HrmsRole[] }>('/api/v1/iam/me')
      );
      const profile: UserProfile = {
        ...raw,
        // IAM returns the login as a placeholder when no employee is linked.
        employeeId: raw.employeeId === raw.userId && !/^EMP-?\d+$/i.test(raw.userId)
          ? '' : raw.employeeId?.trim() ?? '',
        rbacRoles: raw.rbacRoles ?? raw.roles ?? [],
        employerEntityName:
          raw.employerEntityName ??
          EMPLOYER_ENTITY_NAMES[raw.employerEntityId] ??
          raw.employerEntityId,
        department: raw.department ?? '',
        designation: raw.designation ?? '',
      };
      this.#profile.set(profile);
      this.#previewRole.set(null);
      return profile;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load user profile.';
      this.#error.set(message);
      throw err;
    } finally {
      this.#loading.set(false);
    }
  }

  /**
   * Checks whether the current user (or active preview role) holds at least one of the specified roles.
   */
  hasRole(required: HrmsRole | HrmsRole[]): boolean {
    const userRoles = this.effectiveRoles();
    if (userRoles.length === 0) {
      return false;
    }
    const requiredList = Array.isArray(required) ? required : [required];
    return requiredList.some((role) => userRoles.includes(role));
  }

  /**
   * Allows Portal Admin, HR Head, or VP Head to preview sidebar visibility as a target role.
   */
  setPreviewRole(role: HrmsRole | null): void {
    if (!this.canSwitchRoles()) {
      return;
    }
    this.#previewRole.set(role);
  }

  /**
   * Updates the logged-in user's avatar data URL in memory.
   */
  updateAvatar(avatarUrl: string | undefined): void {
    const current = this.#profile();
    if (!current) {
      return;
    }
    this.#profile.set({ ...current, avatarUrl });
  }

  /**
   * Updates editable display fields in the logged-in user's account profile.
   */
  updateAccountDetails(patch: Partial<Pick<UserProfile, 'fullName' | 'department' | 'designation'>>): void {
    const current = this.#profile();
    if (!current) {
      return;
    }
    this.#profile.set({ ...current, ...patch });
  }

  /**
   * Populates an in-memory demo profile for local prototype/dev login without backend.
   */
  loadDemoProfile(role: HrmsRole): UserProfile {
    const presets: Record<HrmsRole, { name: string; empId: string; email: string; dept: string; title: string; entityId?: string }> = {
      ROLE_SUPER_ADMIN: { name: 'Vikramaditya Rao', empId: 'EMP-0001', email: 'admin@hrms.local', dept: 'Platform & IT Security', title: 'Portal Super Admin' },
      ROLE_HR_HEAD: { name: 'Meenakshi Iyer', empId: 'EMP-0102', email: 'hr.head@hrms.local', dept: 'People & Culture', title: 'VP & Head of HR' },
      ROLE_VP_HEAD: { name: 'Sandeep Kulkarni', empId: 'EMP-0045', email: 'vp.head@hrms.local', dept: 'Engineering Delivery', title: 'VP Engineering' },
      ROLE_HR_OPS: { name: 'Ananya Deshmukh', empId: 'EMP-1024', email: 'hr.ops@hrms.local', dept: 'HR Operations', title: 'Lead HR Operations', entityId: 'ENT-02' },
      ROLE_HR_RECRUITER: { name: 'Rohan Malhotra', empId: 'EMP-1180', email: 'recruiter@hrms.local', dept: 'Talent Acquisition', title: 'Senior Tech Recruiter' },
      ROLE_RISK_AUDITOR: { name: 'Priya Nair', empId: 'EMP-1099', email: 'risk.auditor@hrms.local', dept: 'Compliance & Risk', title: 'Pre-Onboarding Risk Auditor' },
      ROLE_PAYROLL_ADMIN: { name: 'Karthik Subramanian', empId: 'EMP-1056', email: 'payroll@hrms.local', dept: 'Payroll & Statutory', title: 'Payroll Lead' },
      ROLE_FINANCE: { name: 'Neha Agarwal', empId: 'EMP-0205', email: 'finance@hrms.local', dept: 'Corporate Finance', title: 'Finance Controller' },
      ROLE_MANAGER: { name: 'Arjun Mehta', empId: 'EMP1001', email: 'manager@hrms.local', dept: 'Cloud Platform', title: 'Engineering Manager' },
      ROLE_PRODUCT_MANAGER: { name: 'Divya Krishnan', empId: 'EMP-2110', email: 'pm@hrms.local', dept: 'Product Management', title: 'Principal Product Manager' },
      ROLE_EMPLOYEE: { name: 'Siddharth Verma', empId: 'EMP-3088', email: 'employee@hrms.local', dept: 'Cloud Platform', title: 'Senior Software Engineer' },
    };
    const meta = presets[role];
    const employerEntityId = meta.entityId ?? 'ENT-01';
    const profile: UserProfile = {
      userId: meta.empId,
      employeeId: meta.empId,
      fullName: meta.name,
      email: meta.email,
      employerEntityId,
      employerEntityName: EMPLOYER_ENTITY_NAMES[employerEntityId] ?? employerEntityId,
      department: meta.dept,
      designation: meta.title,
      rbacRoles: [role],
      permissions: ['*'],
    };
    this.#profile.set(profile);
    this.#previewRole.set(null);
    this.#error.set(null);
    return profile;
  }

  /**
   * Clears in-memory profile and RBAC state on logout or session expiry.
   */
  clear(): void {
    this.#profile.set(null);
    this.#loading.set(false);
    this.#error.set(null);
    this.#previewRole.set(null);
  }
}
