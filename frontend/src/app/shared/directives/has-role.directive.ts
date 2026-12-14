import {
  Directive,
  effect,
  inject,
  input,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { HrmsRole, UserProfileStore } from '../../core/state/user-profile.store';

/**
 * Structural directive that renders the host template only if the authenticated
 * user holds at least one of the specified Keycloak RBAC roles.
 *
 * Usage:
 * ```html
 * <section *appHasRole="['ROLE_RISK_AUDITOR', 'ROLE_SUPER_ADMIN']">...</section>
 * ```
 */
@Directive({
  selector: '[appHasRole]',
  standalone: true,
})
export class HasRoleDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly userStore = inject(UserProfileStore);

  readonly appHasRole = input.required<HrmsRole | HrmsRole[]>();

  private hasView = false;

  constructor() {
    effect(() => {
      const required = this.appHasRole();
      // Read effectiveRoles signal so the effect re-runs whenever profile/roles or preview role change
      this.userStore.effectiveRoles();
      const allowed = this.userStore.hasRole(required);

      if (allowed && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (!allowed && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}
