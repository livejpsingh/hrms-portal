import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HrmsRole, UserProfileStore } from '../state/user-profile.store';

/**
 * Enforces route-level RBAC against `route.data['roles']`.
 * Redirects unauthorized users to their role-appropriate default dashboard.
 */
export const rbacGuard: CanActivateFn = (route) => {
  const userStore = inject(UserProfileStore);
  const router = inject(Router);

  const requiredRoles = route.data['roles'] as HrmsRole[] | undefined;
  if (!requiredRoles || requiredRoles.length === 0) {
    return true;
  }

  if (!userStore.isLoaded()) {
    return router.createUrlTree(['/login']);
  }

  if (userStore.hasRole(requiredRoles)) {
    return true;
  }

  const fallbackRoute = userStore.defaultDashboardRoute();
  const targetPath = '/' + route.pathFromRoot.flatMap((r) => r.url.map((s) => s.path)).join('/');
  if (targetPath === fallbackRoute) {
    return router.createUrlTree(['/login']);
  }

  return router.createUrlTree([fallbackRoute]);
};
