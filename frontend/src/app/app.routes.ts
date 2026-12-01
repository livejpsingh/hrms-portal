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
    path: '**',
    redirectTo: 'login',
  },
];
