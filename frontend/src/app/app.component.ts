import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SessionTimeoutService } from './core/auth/session-timeout.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />

    @if (sessionTimeout.showWarning()) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-timeout-title"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4"
      >
        <div class="hrms-card w-full max-w-md space-y-4">
          <div class="flex items-center justify-between">
            <h2 id="session-timeout-title" class="text-lg font-semibold text-slate-900">
              Session Expiring Soon
            </h2>
            <span class="hrms-badge-amber">
              {{ sessionTimeout.remainingSeconds() }}s
            </span>
          </div>
          <p class="text-sm text-slate-600">
            For your security, your HRMS session will automatically sign out due to
            inactivity.
          </p>
          <div class="flex justify-end gap-3">
            <button
              type="button"
              class="hrms-btn-primary text-sm"
              (click)="sessionTimeout.extendSession()"
            >
              Stay Signed In
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class AppComponent {
  readonly sessionTimeout = inject(SessionTimeoutService);
}
