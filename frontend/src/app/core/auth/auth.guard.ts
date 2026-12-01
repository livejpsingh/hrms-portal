import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakAuthService } from './keycloak-auth.service';

/**
 * Blocks unauthenticated access to all protected routes and redirects to `/login`.
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(KeycloakAuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};
