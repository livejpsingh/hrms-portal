import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { KeycloakAuthService } from '../auth/keycloak-auth.service';

/**
 * Generates a W3C Trace Context `traceparent` header:
 * `00-<32-hex-trace-id>-<16-hex-span-id>-01`
 */
function createW3cTraceParent(): string {
  const traceBytes = new Uint8Array(16);
  const spanBytes = new Uint8Array(8);
  crypto.getRandomValues(traceBytes);
  crypto.getRandomValues(spanBytes);

  const toHex = (bytes: Uint8Array): string =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

  return `00-${toHex(traceBytes)}-${toHex(spanBytes)}-01`;
}

/**
 * Attaches the in-memory Bearer JWT (for `/api/` calls) and a W3C `traceparent`
 * correlation header to outgoing HTTP requests.
 */
export const jwtAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(KeycloakAuthService);
  const token = authService.getAccessToken();

  // Only attach Bearer JWT and traceparent to internal API Gateway endpoints
  const isApiRequest = req.url.startsWith('/api/') || req.url.startsWith(`${window.location.origin}/api/`);
  if (!isApiRequest) {
    return next(req);
  }

  const headers: Record<string, string> = {
    traceparent: createW3cTraceParent(),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return next(req.clone({ setHeaders: headers }));
};
