import { environment } from '../../../environments/environment';

const LOCAL_QUICK_LOGIN_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/**
 * Quick-login / demo-session bypass is permitted ONLY in non-production builds
 * when served from a local loopback host (`localhost`, `127.0.0.1`, `::1`).
 */
export function isQuickLoginEnabled(): boolean {
  return (
    environment.enableQuickLogin &&
    typeof window !== 'undefined' &&
    LOCAL_QUICK_LOGIN_HOSTS.has(window.location.hostname)
  );
}
