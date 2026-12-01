import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type HrmsRole =
  | 'ROLE_EMPLOYEE'
  | 'ROLE_MANAGER'
  | 'ROLE_HR_RECRUITER'
  | 'ROLE_RISK_AUDITOR'
  | 'ROLE_HR_OPS'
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
  rbacRoles: HrmsRole[];
  permissions: string[];
}

const ADMIN_OPS_ROLES: ReadonlySet<HrmsRole> = new Set<HrmsRole>([
  'ROLE_HR_RECRUITER',
  'ROLE_RISK_AUDITOR',
  'ROLE_HR_OPS',
  'ROLE_PAYROLL_ADMIN',
  'ROLE_SUPER_ADMIN',
]);

/**
 * Signal-based store for the authenticated user's profile and RBAC roles,
 * hydrated from `GET /api/v1/iam/me`.
 */
@Injectable({ providedIn: 'root' })
export class UserProfileStore {
  private readonly http = inject(HttpClient);

  readonly #profile = signal<UserProfile | null>(null);
  readonly #loading = signal<boolean>(false);
  readonly #error = signal<string | null>(null);

  readonly profile = this.#profile.asReadonly();
  readonly loading = this.#loading.asReadonly();
  readonly error = this.#error.asReadonly();

  readonly isLoaded = computed(() => this.#profile() !== null);
  readonly roles = computed<HrmsRole[]>(() => this.#profile()?.rbacRoles ?? []);

  readonly isAdminOrOps = computed(() =>
    this.roles().some((role) => ADMIN_OPS_ROLES.has(role))
  );

  readonly defaultDashboardRoute = computed(() =>
    this.isAdminOrOps() ? '/dashboard/admin' : '/dashboard/user'
  );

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
        rbacRoles: raw.rbacRoles ?? raw.roles ?? [],
        employerEntityName: raw.employerEntityName ?? raw.employerEntityId,
        department: raw.department ?? '',
        designation: raw.designation ?? '',
      };
      this.#profile.set(profile);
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
   * Checks whether the current user holds at least one of the specified roles.
   */
  hasRole(required: HrmsRole | HrmsRole[]): boolean {
    const userRoles = this.roles();
    if (userRoles.length === 0) {
      return false;
    }
    const requiredList = Array.isArray(required) ? required : [required];
    return requiredList.some((role) => userRoles.includes(role));
  }

  /**
   * Clears in-memory profile and RBAC state on logout or session expiry.
   */
  clear(): void {
    this.#profile.set(null);
    this.#loading.set(false);
    this.#error.set(null);
  }
}
