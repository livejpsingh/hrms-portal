import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, UrlSegment, UrlTree } from '@angular/router';
import { HrmsRole, UserProfileStore } from '../state/user-profile.store';
import { rbacGuard } from './rbac.guard';

describe('rbacGuard', () => {
  let router: Router;
  let userStore: {
    isLoaded: jasmine.Spy;
    hasRole: jasmine.Spy;
    defaultDashboardRoute: jasmine.Spy;
  };

  beforeEach(() => {
    userStore = {
      isLoaded: jasmine.createSpy('isLoaded').and.returnValue(false),
      hasRole: jasmine.createSpy('hasRole').and.returnValue(false),
      defaultDashboardRoute: jasmine.createSpy('defaultDashboardRoute').and.returnValue('/dashboard/user'),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: UserProfileStore, useValue: userStore },
        provideRouter([]),
      ],
    });

    router = TestBed.inject(Router);
  });

  it('allows routes without required roles', () => {
    expect(guard(makeRoute(undefined))).toBeTrue();
    expect(guard(makeRoute([]))).toBeTrue();
    expect(userStore.isLoaded).not.toHaveBeenCalled();
  });

  it('redirects to login while the user profile is not loaded', () => {
    expectRedirect(guard(makeRoute(['ROLE_EMPLOYEE'])), '/login');
    expect(userStore.isLoaded).toHaveBeenCalled();
    expect(userStore.hasRole).not.toHaveBeenCalled();
  });

  it('allows a user who has a required role', () => {
    userStore.isLoaded.and.returnValue(true);
    userStore.hasRole.and.returnValue(true);

    expect(guard(makeRoute(['ROLE_EMPLOYEE']))).toBeTrue();
  });

  it('redirects to login rather than looping on the default dashboard', () => {
    userStore.isLoaded.and.returnValue(true);
    userStore.hasRole.and.returnValue(false);

    expectRedirect(guard(makeRoute(['ROLE_HR_OPS'], ['dashboard', 'user'])), '/login');
  });

  it('redirects unauthorized users to their role-appropriate dashboard', () => {
    userStore.isLoaded.and.returnValue(true);
    userStore.hasRole.and.returnValue(false);
    userStore.defaultDashboardRoute.and.returnValue('/dashboard/admin');

    expectRedirect(guard(makeRoute(['ROLE_HR_OPS'], ['dashboard', 'user'])), '/dashboard/admin');
  });

  function guard(route: ActivatedRouteSnapshot): boolean | UrlTree {
    const result = TestBed.runInInjectionContext(() =>
      rbacGuard(route, router.routerState.snapshot),
    );
    if (typeof result === 'boolean' || result instanceof UrlTree) {
      return result;
    }
    throw new Error('Expected rbacGuard to return synchronously');
  }

  function expectRedirect(result: boolean | UrlTree, expectedUrl: string): void {
    expect(result instanceof UrlTree).toBeTrue();
    if (result instanceof UrlTree) {
      expect(router.serializeUrl(result)).toBe(expectedUrl);
    }
  }

  function makeRoute(roles: HrmsRole[] | undefined, paths: string[] = []): ActivatedRouteSnapshot {
    return {
      data: roles === undefined ? {} : { roles },
      pathFromRoot: paths.map((path) => ({
        url: [new UrlSegment(path, {})],
      })),
    } as ActivatedRouteSnapshot;
  }
});
