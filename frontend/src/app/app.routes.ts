import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { rbacGuard } from './core/auth/rbac.guard';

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
    path: 'dashboard/user',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER'],
    },
    loadComponent: () =>
      import('./screens/user-dashboard-screen/user-dashboard-screen.component').then(
        (m) => m.UserDashboardScreenComponent
      ),
  },
  {
    path: 'dashboard/admin',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: [
        'ROLE_HR_RECRUITER',
        'ROLE_RISK_AUDITOR',
        'ROLE_HR_OPS',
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
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_HR_RECRUITER', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/recruitment-screen/recruitment-screen.component').then(
        (m) => m.RecruitmentScreenComponent
      ),
  },
  {
    path: 'risk-audit/queue',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_RISK_AUDITOR', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/risk-audit-screen/risk-audit-screen.component').then(
        (m) => m.RiskAuditScreenComponent
      ),
  },
  {
    path: 'bgv/cases',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_HR_RECRUITER', 'ROLE_RISK_AUDITOR', 'ROLE_HR_OPS', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/bgv-screen/bgv-screen.component').then(
        (m) => m.BgvScreenComponent
      ),
  },
  {
    path: 'onboarding/documents',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_HR_OPS', 'ROLE_EMPLOYEE', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/onboarding-docs-screen/onboarding-docs-screen.component').then(
        (m) => m.OnboardingDocsScreenComponent
      ),
  },
  {
    path: 'employees/directory',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_HR_OPS', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/employee-master-screen/employee-master-screen.component').then(
        (m) => m.EmployeeMasterScreenComponent
      ),
  },
  {
    path: 'payroll/console',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_PAYROLL_ADMIN', 'ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/payroll-screen/payroll-screen.component').then(
        (m) => m.PayrollScreenComponent
      ),
  },
  {
    path: 'payroll/my-payslips',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_PAYROLL_ADMIN', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/payroll-screen/payroll-screen.component').then(
        (m) => m.PayrollScreenComponent
      ),
  },
  {
    path: 'time/timesheets',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_EMPLOYEE', 'ROLE_MANAGER', 'ROLE_HR_OPS', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/time-attendance-screen/time-attendance-screen.component').then(
        (m) => m.TimeAttendanceScreenComponent
      ),
  },
  {
    path: 'admin/ops',
    canActivate: [authGuard, rbacGuard],
    data: {
      roles: ['ROLE_RISK_AUDITOR', 'ROLE_SUPER_ADMIN'],
    },
    loadComponent: () =>
      import('./screens/admin-ops-screen/admin-ops-screen.component').then(
        (m) => m.AdminOpsScreenComponent
      ),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
