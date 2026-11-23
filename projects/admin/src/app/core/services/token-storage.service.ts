import { Injectable } from '@angular/core';
import { PlatformUser } from '../models/auth.model';
import { TenantSession, TenantUser } from '../models/tenant-auth.model';

const TOKEN_KEY = 'platform.access_token';
/** Old builds kept the refresh token here; it now lives only in an HttpOnly cookie. */
const LEGACY_REFRESH_KEY = 'platform.refresh_token';
const USER_KEY = 'platform.user';
const TENANT_SESSION_KEY = 'tenant.session';
const TENANT_SLUG_KEY = 'tenant.active_slug';

/**
 * Only short-lived access tokens are kept here. Refresh tokens are HttpOnly cookies the
 * API sets on login, so page scripts (and any injected script) can never read them.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  constructor() {
    try {
      localStorage.removeItem(LEGACY_REFRESH_KEY);
      const raw = localStorage.getItem(TENANT_SESSION_KEY);
      if (raw && raw.includes('"refresh_token"')) {
        const { refresh_token, ...rest } = JSON.parse(raw);
        localStorage.setItem(TENANT_SESSION_KEY, JSON.stringify(rest));
      }
    } catch {
      // storage unavailable or corrupt: nothing to clean
    }
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  /** New access token after a cookie refresh. */
  saveToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  get user(): PlatformUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlatformUser;
    } catch {
      return null;
    }
  }

  save(token: string, user: PlatformUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  saveUser(user: PlatformUser): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  // ─── Tenant session ────────────────────────────────────────────────────────
  get tenantSession(): TenantSession | null {
    const raw = localStorage.getItem(TENANT_SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as TenantSession;
    } catch {
      return null;
    }
  }

  get tenantSlug(): string | null {
    return localStorage.getItem(TENANT_SLUG_KEY);
  }

  get tenantUser(): TenantUser | null {
    return this.tenantSession?.user ?? null;
  }

  saveTenantSlug(slug: string): void {
    localStorage.setItem(TENANT_SLUG_KEY, slug);
  }

  saveTenantSession(session: TenantSession): void {
    const { refresh_token, ...safe } = session;
    localStorage.setItem(TENANT_SESSION_KEY, JSON.stringify(safe));
    localStorage.setItem(TENANT_SLUG_KEY, session.tenant.slug);
  }

  /** New shop access token after a cookie refresh; the rest of the session is kept. */
  saveTenantToken(token: string): void {
    const session = this.tenantSession;
    if (session) localStorage.setItem(TENANT_SESSION_KEY, JSON.stringify({ ...session, token }));
  }

  clearTenantSession(): void {
    localStorage.removeItem(TENANT_SESSION_KEY);
  }

  clearTenant(): void {
    localStorage.removeItem(TENANT_SESSION_KEY);
    localStorage.removeItem(TENANT_SLUG_KEY);
  }
}
