import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserProfileStore } from '../state/user-profile.store';
import { KeycloakAuthService } from './keycloak-auth.service';
import { SessionTimeoutService } from './session-timeout.service';

/**
 * Blocks unauthenticated access to all protected routes, restores active OIDC
 * sessions + user profile on full-page reload, and redirects to `/login` if unauthenticated.
 */
export const authGuard: CanActivateFn = async () => {
  const authService = inject(KeycloakAuthService);
  const userStore = inject(UserProfileStore);
  const sessionTimeout = inject(SessionTimeoutService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    const restored = await authService.silentRefresh();
    if (!restored || !authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }
  }

  if (!userStore.isLoaded()) {
    try {
      await userStore.loadProfile();
    } catch {
      authService.logout(false);
      userStore.clear();
      return router.createUrlTree(['/login']);
    }
  }

  sessionTimeout.start();
  return true;
};
