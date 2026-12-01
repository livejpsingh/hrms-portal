import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { KeycloakAuthService } from '../../core/auth/keycloak-auth.service';
import { SessionTimeoutService } from '../../core/auth/session-timeout.service';
import { UserProfileStore } from '../../core/state/user-profile.store';

/**
 * Handles the OIDC Authorization Code + PKCE callback at `/auth/callback`,
 * hydrates UserProfileStore from `/api/v1/iam/me`, starts idle-timeout
 * monitoring, and routes to the role-appropriate dashboard.
 */
@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-surface flex items-center justify-center px-4">
      <section class="hrms-card w-full max-w-md text-center space-y-4">
        @if (errorMessage()) {
          <h1 class="text-lg font-semibold text-status-red">Authentication Failed</h1>
          <p class="text-sm text-slate-600">{{ errorMessage() }}</p>
          <a routerLink="/login" class="hrms-btn-primary inline-flex">
            Return to Login
          </a>
        } @else {
          <h1 class="text-lg font-semibold text-slate-900">Completing Secure Sign-In</h1>
          <p class="text-sm text-slate-600">
            Verifying OIDC session and loading your RBAC permissions...
          </p>
        }
      </section>
    </main>
  `,
})
export class AuthCallbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(KeycloakAuthService);
  private readonly userStore = inject(UserProfileStore);
  private readonly sessionTimeout = inject(SessionTimeoutService);

  readonly errorMessage = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const queryParams = this.route.snapshot.queryParamMap;
    const error = queryParams.get('error');
    const code = queryParams.get('code');
    const state = queryParams.get('state');

    if (error) {
      this.errorMessage.set(`SSO provider returned error: ${error}`);
      return;
    }

    if (!code || !state) {
      this.errorMessage.set('Missing OIDC authorization code or state parameter.');
      return;
    }

    try {
      await this.authService.handleAuthCallback(code, state);
      await this.userStore.loadProfile();
      this.sessionTimeout.start();
      await this.router.navigateByUrl(this.userStore.defaultDashboardRoute(), {
        replaceUrl: true,
      });
    } catch (err) {
      this.authService.logout(false);
      this.userStore.clear();
      this.errorMessage.set(
        err instanceof Error ? err.message : 'Failed to complete SSO authentication.'
      );
    }
  }
}
