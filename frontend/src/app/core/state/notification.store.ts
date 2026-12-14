import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { BackendNotificationItem, HrmsApiService } from '../../features/hrms-api.service';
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

const OFFLINE_INITIAL_ITEMS: HrmsNotificationItem[] = [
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
];

/**
 * Signal-based store for header change notifications and email dispatch status,
 * hydrated from `notification-pdf-service` with offline fallback.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly profileStore = inject(UserProfileStore);
  private readonly api = inject(HrmsApiService);

  readonly #items = signal<HrmsNotificationItem[]>(OFFLINE_INITIAL_ITEMS);
  private loadedRecipient: string | null = null;

  readonly items = this.#items.asReadonly();
  readonly unreadCount = computed(() => this.#items().filter((n) => !n.read).length);
  readonly latest = computed(() => this.#items()[0] ?? null);

  async load(recipient?: string): Promise<void> {
    const targetRecipient = recipient ?? this.profileStore.profile()?.email;
    this.loadedRecipient = targetRecipient ?? null;
    try {
      const backendItems = await firstValueFrom(this.api.getNotifications(targetRecipient));
      this.#items.set(backendItems.map((item) => this.mapBackendNotification(item)));
    } catch {
      // Keep offline fallback items when notification service is unreachable
    }
  }

  reset(): void {
    this.#items.set([]);
    this.loadedRecipient = null;
  }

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

  async markRead(id: string): Promise<void> {
    this.#items.update((list) =>
      list.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    if (!id.startsWith('NTF-')) {
      try {
        await firstValueFrom(this.api.markNotificationRead(id));
      } catch {
        // Optimistic read state retained on offline fallback
      }
    }
  }

  markAllRead(recipient?: string): void {
    this.#items.update((list) => list.map((n) => ({ ...n, read: true })));
    const targetRecipient = recipient ?? this.profileStore.profile()?.email;
    void firstValueFrom(this.api.markAllNotificationsRead(targetRecipient)).catch(() => undefined);
  }

  private mapBackendNotification(item: BackendNotificationItem): HrmsNotificationItem {
    return {
      id: item.id,
      title: item.subject || item.templateCode,
      message: `${item.channel} · ${item.templateCode} (${item.status})`,
      screenId: 'NTF',
      timestamp: item.sentAt
        ? new Date(item.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'Recent',
      read: Boolean(item.readFlag),
      emailDispatched: item.channel === 'EMAIL',
      emailTo: item.recipient,
      emailSubject: item.subject,
    };
  }
}
