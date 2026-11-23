import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ShopContextService } from './shop-context.service';

export interface SellerProfile {
  id: number;
  business_name: string;
  owner_name: string;
  email: string;
  phone: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  commission_rate: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  gst_number: string | null;
  pan_number: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  upi_id: string | null;
  pending_payout_details?: Record<string, string | null> | null;
}

/**
 * Seller Centre session + API. Seller tokens are kept apart from the customer session,
 * stored per shop (so two shops in one browser never share a seller session), and sent
 * explicitly on every call.
 */
@Injectable({ providedIn: 'root' })
export class SellerService {
  private readonly base = environment.apiBaseUrl;
  private readonly profileSubject: BehaviorSubject<SellerProfile | null>;
  readonly profile$: Observable<SellerProfile | null>;

  constructor(
    private http: HttpClient,
    private shop: ShopContextService,
  ) {
    this.profileSubject = new BehaviorSubject<SellerProfile | null>(this.readProfile());
    this.profile$ = this.profileSubject.asObservable();
  }

  get token(): string {
    return this.read(this.tokenKey) || '';
  }

  get profile(): SellerProfile | null {
    return this.profileSubject.value;
  }

  get isLoggedIn(): boolean {
    return !!this.token;
  }

  register(data: Record<string, unknown>): Observable<{ message: string }> {
    return this.http
      .post<any>(`${this.base}/seller-auth/signup`, data, { params: this.params() })
      .pipe(map((res) => ({ message: res.message || 'Thanks! Your application will be reviewed shortly.' })));
  }

  login(email: string, password: string): Observable<SellerProfile> {
    return this.http.post<any>(`${this.base}/seller-auth/login`, { email, password }, { params: this.params() }).pipe(
      tap((res) => this.startSession(res.data.token, res.data.seller)),
      map((res) => res.data.seller),
    );
  }

  startSession(token: string, seller: SellerProfile): void {
    this.write(this.tokenKey, token);
    this.setProfile(seller);
  }

  /** A password change signs out older sessions; the API returns a new token for this one. */
  replaceToken(token: string | undefined): void {
    if (token) this.write(this.tokenKey, token);
  }

  logout(): void {
    this.remove(this.tokenKey);
    this.remove(this.profileKey);
    this.profileSubject.next(null);
  }

  get<T>(path: string, params?: Record<string, any>): Observable<T> {
    return this.http.get<T>(`${this.base}${path}`, { headers: this.headers(), params: this.params(params) });
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(`${this.base}${path}`, body, { headers: this.headers(), params: this.params() });
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(`${this.base}${path}`, body, { headers: this.headers(), params: this.params() });
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http.patch<T>(`${this.base}${path}`, body, { headers: this.headers(), params: this.params() });
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(`${this.base}${path}`, { headers: this.headers(), params: this.params() });
  }

  refreshProfile(): Observable<SellerProfile> {
    return this.get<any>('/seller-auth/me').pipe(
      map((res) => res.data),
      tap((p) => this.setProfile(p)),
    );
  }

  setProfile(profile: SellerProfile): void {
    this.write(this.profileKey, JSON.stringify(profile));
    this.profileSubject.next(profile);
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.token}` });
  }

  /** Query params plus ?tenant=<slug> when the shop was picked locally. */
  private params(extra?: Record<string, any>): HttpParams {
    let params = new HttpParams();
    Object.entries(extra || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    });
    if (this.shop.slug) params = params.set('tenant', this.shop.slug);
    return params;
  }

  private get tokenKey(): string {
    return `sf.seller.token:${this.shop.slug || 'default'}`;
  }

  private get profileKey(): string {
    return `sf.seller.profile:${this.shop.slug || 'default'}`;
  }

  private readProfile(): SellerProfile | null {
    try {
      return JSON.parse(this.read(this.profileKey) || 'null');
    } catch {
      return null;
    }
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // storage blocked: the session lasts for this page only
    }
  }

  private remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}
