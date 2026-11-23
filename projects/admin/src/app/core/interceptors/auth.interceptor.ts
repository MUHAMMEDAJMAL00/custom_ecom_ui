import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { TokenStorageService } from '../services/token-storage.service';

/**
 * Adds the bearer token and shop headers, and sends the API's HttpOnly refresh cookie
 * (withCredentials). Access tokens are short-lived: on a 401 the token is refreshed once
 * through the cookie and the request is retried; if that fails the user signs in again.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  /** Bypasses the interceptors, so the refresh call can't loop back through here. */
  private readonly raw: HttpClient;
  private platformRefresh?: Observable<string>;
  private tenantRefresh?: Observable<string>;

  constructor(
    private storage: TokenStorageService,
    private router: Router,
    backend: HttpBackend,
  ) {
    this.raw = new HttpClient(backend);
  }

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler,
  ): Observable<HttpEvent<unknown>> {
    const path = this.pathOf(request.url);
    const isPlatform = /\/api\/v\d+\/platform\//.test(path) || path.startsWith('/platform/');
    const isAuthCall =
      path.endsWith('/auth/login') ||
      path.endsWith('/auth/refresh') ||
      path.endsWith('/auth/logout') ||
      path.endsWith('/auth/accept-invite');

    const send = (token: string | null | undefined) => next.handle(this.decorate(request, isPlatform, token));
    const token = isPlatform ? this.storage.token : this.storage.tenantSession?.token;

    return send(token).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401 || isAuthCall) return throwError(() => error);
        return this.refresh(isPlatform).pipe(
          switchMap((fresh) => send(fresh)),
          catchError((retryError: unknown) => {
            this.signOut(isPlatform);
            return throwError(() => (retryError instanceof HttpErrorResponse && retryError.status !== 401 ? retryError : error));
          }),
        );
      }),
    );
  }

  private decorate(request: HttpRequest<unknown>, isPlatform: boolean, token: string | null | undefined): HttpRequest<unknown> {
    // The session's own slug must win: a stale saved slug would send this token to another shop.
    const tenantSlug = this.storage.tenantSession?.tenant.slug || this.storage.tenantSlug;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (!isPlatform && tenantSlug) headers['X-Tenant'] = tenantSlug;
    // Branch picked in the shop header (MySkin X-Store-ID); the API allows only assigned branches.
    const storeId = sessionStorage.getItem('tenant.active_store_id');
    if (!isPlatform && storeId && !request.headers.has('X-Store-ID')) headers['X-Store-ID'] = storeId;
    return request.clone({ setHeaders: headers, withCredentials: this.isApi(request.url) });
  }

  /** One refresh at a time per session kind; parallel 401s share it. */
  private refresh(isPlatform: boolean): Observable<string> {
    if (isPlatform) {
      this.platformRefresh ??= this.callRefresh('/platform/auth/refresh', {}).pipe(
        map((token) => {
          this.storage.saveToken(token);
          return token;
        }),
        finalize(() => (this.platformRefresh = undefined)),
        shareReplay(1),
      );
      return this.platformRefresh;
    }
    const slug = this.storage.tenantSession?.tenant.slug || this.storage.tenantSlug;
    if (!slug || !this.storage.tenantSession) return throwError(() => new Error('No shop session'));
    this.tenantRefresh ??= this.callRefresh('/auth/refresh', { 'X-Tenant': slug }).pipe(
      map((token) => {
        this.storage.saveTenantToken(token);
        return token;
      }),
      finalize(() => (this.tenantRefresh = undefined)),
      shareReplay(1),
    );
    return this.tenantRefresh;
  }

  private callRefresh(path: string, headers: Record<string, string>): Observable<string> {
    return this.raw
      .post<{ data: { token: string } }>(`${environment.apiBaseUrl}${path}`, {}, { headers, withCredentials: true })
      .pipe(map((res) => res.data.token));
  }

  private signOut(isPlatform: boolean): void {
    if (isPlatform) {
      this.storage.clear();
      void this.router.navigate(['/platform/login']);
    } else {
      this.storage.clearTenantSession();
      const slug = this.storage.tenantSlug;
      void this.router.navigate(slug ? ['/t', slug, 'login'] : ['/platform/login']);
    }
  }

  private isApi(url: string): boolean {
    return url.startsWith(environment.apiBaseUrl) || url.startsWith('/api/');
  }

  private pathOf(url: string): string {
    try {
      return new URL(url, window.location.origin).pathname;
    } catch {
      return url.split(/[?#]/)[0];
    }
  }
}
