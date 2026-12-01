import { DestroyRef, inject, Injectable, NgZone, signal } from '@angular/core';
import { UserProfileStore } from '../state/user-profile.store';
import { KeycloakAuthService } from './keycloak-auth.service';

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const WARNING_THRESHOLD_MS = 13 * 60 * 1000; // 13 minutes (2-min warning)
const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'] as const;

/**
 * Compliance idle-session monitor:
 * - Surfaces a warning at 13 minutes of inactivity.
 * - Forces Keycloak SSO logout and wipes in-memory state at 15 minutes.
 */
@Injectable({ providedIn: 'root' })
export class SessionTimeoutService {
  private readonly authService = inject(KeycloakAuthService);
  private readonly userStore = inject(UserProfileStore);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  readonly showWarning = signal(false);
  readonly remainingSeconds = signal(120);

  private warningTimerId: ReturnType<typeof setTimeout> | null = null;
  private logoutTimerId: ReturnType<typeof setTimeout> | null = null;
  private countdownIntervalId: ReturnType<typeof setInterval> | null = null;
  private isMonitoring = false;

  private readonly onActivity = (): void => {
    if (!this.authService.isAuthenticated()) {
      return;
    }
    this.ngZone.run(() => {
      this.resetTimers();
    });
  };

  constructor() {
    this.destroyRef.onDestroy(() => this.stop());
  }

  /**
   * Starts monitoring user activity for idle session expiration.
   */
  start(): void {
    if (this.isMonitoring) {
      return;
    }
    this.isMonitoring = true;

    this.ngZone.runOutsideAngular(() => {
      for (const eventName of ACTIVITY_EVENTS) {
        window.addEventListener(eventName, this.onActivity, { passive: true });
      }
    });

    this.resetTimers();
  }

  /**
   * Stops monitoring and clears all pending timers.
   */
  stop(): void {
    if (!this.isMonitoring) {
      return;
    }
    this.isMonitoring = false;

    for (const eventName of ACTIVITY_EVENTS) {
      window.removeEventListener(eventName, this.onActivity);
    }

    this.clearTimers();
    this.showWarning.set(false);
  }

  /**
   * Extends the active session when the user acknowledges the idle warning.
   */
  extendSession(): void {
    this.resetTimers();
  }

  private resetTimers(): void {
    this.clearTimers();
    this.showWarning.set(false);
    this.remainingSeconds.set(Math.floor((IDLE_TIMEOUT_MS - WARNING_THRESHOLD_MS) / 1000));

    this.warningTimerId = setTimeout(() => {
      this.showWarning.set(true);
      this.startCountdown();
    }, WARNING_THRESHOLD_MS);

    this.logoutTimerId = setTimeout(() => {
      this.forceLogout();
    }, IDLE_TIMEOUT_MS);
  }

  private startCountdown(): void {
    if (this.countdownIntervalId !== null) {
      clearInterval(this.countdownIntervalId);
    }
    this.countdownIntervalId = setInterval(() => {
      this.remainingSeconds.update((sec) => Math.max(0, sec - 1));
    }, 1000);
  }

  private forceLogout(): void {
    this.stop();
    this.userStore.clear();
    this.authService.logout(true);
  }

  private clearTimers(): void {
    if (this.warningTimerId !== null) {
      clearTimeout(this.warningTimerId);
      this.warningTimerId = null;
    }
    if (this.logoutTimerId !== null) {
      clearTimeout(this.logoutTimerId);
      this.logoutTimerId = null;
    }
    if (this.countdownIntervalId !== null) {
      clearInterval(this.countdownIntervalId);
      this.countdownIntervalId = null;
    }
  }
}
