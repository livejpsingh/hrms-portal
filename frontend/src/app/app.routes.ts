import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { rbacGuard } from './core/auth/rbac.guard';
import { AppShellComponent } from './shared/components/app-shell/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./screens/login-screen/login-screen.component').then(
        (m) => m.LoginScreenComponent
      ),
  },
  {
    path: 'auth/callback',
    loadComponent: () =>
      import('./screens/login-screen/auth-callback.component').then(
        (m) => m.AuthCallbackComponent
      ),
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard/user',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_FINANCE', 'ROLE_SUPER_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR'],
        },
        loadComponent: () =>
          import('./screens/user-dashboard-screen/user-dashboard-screen.component').then(
            (m) => m.UserDashboardScreenComponent
          ),
      },
      {
        path: 'dashboard/admin',
        canActivate: [rbacGuard],
        data: {
          roles: [
            'ROLE_HR_RECRUITER',
            'ROLE_RISK_AUDITOR',
            'ROLE_HR_OPS',
            'ROLE_HR_HEAD',
            'ROLE_VP_HEAD',
            'ROLE_FINANCE',
            'ROLE_PAYROLL_ADMIN',
            'ROLE_SUPER_ADMIN',
          ],
        },
        loadComponent: () =>
          import('./screens/admin-dashboard-screen/admin-dashboard-screen.component').then(
            (m) => m.AdminDashboardScreenComponent
          ),
      },
      {
        path: 'recruitment/jds',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_MANAGER', 'ROLE_PRODUCT_MANAGER', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/recruitment-screen/recruitment-screen.component').then(
            (m) => m.RecruitmentScreenComponent
          ),
      },
      {
        path: 'recruitment/candidates',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/recruitment-screen/recruitment-screen.component').then(
            (m) => m.RecruitmentScreenComponent
          ),
      },
      {
        path: 'risk-audit/queue',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_RISK_AUDITOR', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/risk-audit-screen/risk-audit-screen.component').then(
            (m) => m.RiskAuditScreenComponent
          ),
      },
      {
        path: 'bgv/cases',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR', 'ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/bgv-screen/bgv-screen.component').then(
            (m) => m.BgvScreenComponent
          ),
      },
      {
        path: 'onboarding/documents',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_HR_OPS', 'ROLE_HR_RECRUITER', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_EMPLOYEE', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/onboarding-docs-screen/onboarding-docs-screen.component').then(
            (m) => m.OnboardingDocsScreenComponent
          ),
      },
      {
        path: 'employees/directory',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/employee-master-screen/employee-master-screen.component').then(
            (m) => m.EmployeeMasterScreenComponent
          ),
      },
      {
        path: 'payroll/console',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_PAYROLL_ADMIN', 'ROLE_FINANCE', 'ROLE_HR_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/payroll-screen/payroll-screen.component').then(
            (m) => m.PayrollScreenComponent
          ),
      },
      {
        path: 'payroll/my-payslips',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/payroll-screen/payroll-screen.component').then(
            (m) => m.PayrollScreenComponent
          ),
      },
      {
        path: 'time/timesheets',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/time-attendance-screen/time-attendance-screen.component').then(
            (m) => m.TimeAttendanceScreenComponent
          ),
      },
      {
        path: 'offboarding/fnf',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_EMPLOYEE', 'ROLE_HR_OPS', 'ROLE_HR_HEAD', 'ROLE_FINANCE', 'ROLE_PAYROLL_ADMIN', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/offboarding-fnf-screen/offboarding-fnf-screen.component').then(
            (m) => m.OffboardingFnfScreenComponent
          ),
      },
      {
        path: 'admin/ops',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_RISK_AUDITOR', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_FINANCE', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/admin-ops-screen/admin-ops-screen.component').then(
            (m) => m.AdminOpsScreenComponent
          ),
      },
      {
        path: 'admin/cache',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/admin-ops-screen/admin-ops-screen.component').then(
            (m) => m.AdminOpsScreenComponent
          ),
      },
      {
        path: 'admin/audit-logs',
        canActivate: [rbacGuard],
        data: {
          roles: ['ROLE_RISK_AUDITOR', 'ROLE_HR_HEAD', 'ROLE_VP_HEAD', 'ROLE_FINANCE', 'ROLE_SUPER_ADMIN'],
        },
        loadComponent: () =>
          import('./screens/admin-ops-screen/admin-ops-screen.component').then(
            (m) => m.AdminOpsScreenComponent
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
