import { computed, inject, Injectable, signal } from '@angular/core';
import { UserProfileStore } from './user-profile.store';

export interface HrmsNotificationItem {
  id: string;
  title: string;
  message: string;
  screenId: string;
  timestamp: string;
  read: boolean;
  emailDispatched: boolean;
  emailTo: string;
  emailSubject: string;
}

/**
 * Signal-based store for header change notifications and email dispatch status.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly profileStore = inject(UserProfileStore);

  readonly #items = signal<HrmsNotificationItem[]>([
    {
      id: 'NTF-1001',
      title: 'Session Authenticated',
      message: 'Signed in via Enterprise Keycloak OIDC SSO.',
      screenId: 'SCR-01',
      timestamp: 'Just now',
      read: false,
      emailDispatched: false,
      emailTo: '',
      emailSubject: '',
    },
  ]);

  readonly items = this.#items.asReadonly();
  readonly unreadCount = computed(() => this.#items().filter((n) => !n.read).length);
  readonly latest = computed(() => this.#items()[0] ?? null);

  push(title: string, message: string, screenId: string, emailSubject?: string): void {
    const email = this.profileStore.profile()?.email ?? 'user@hrms.local';
    const next: HrmsNotificationItem = {
      id: `NTF-${Math.floor(1000 + Math.random() * 9000)}`,
      title,
      message,
      screenId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      emailDispatched: Boolean(emailSubject),
      emailTo: email,
      emailSubject: emailSubject ?? `[HRMS Portal] ${title}`,
    };
    this.#items.update((list) => [next, ...list].slice(0, 20));
  }

  markAllRead(): void {
    this.#items.update((list) => list.map((n) => ({ ...n, read: true })));
  }
}
