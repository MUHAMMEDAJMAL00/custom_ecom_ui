import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Deployment facts owned by the API (GET /platform/config). Shop addresses are
 * <slug>.<rootDomain>; reading it from the API keeps the admin from showing a different
 * domain than the API actually creates. Falls back to the build-time value if the API
 * can't be reached.
 */
@Injectable({ providedIn: 'root' })
export class PlatformConfigService {
  rootDomain = environment.rootDomain;
  private readonly http: HttpClient;

  constructor(backend: HttpBackend) {
    // Plain client: no auth interceptor needed for this public endpoint
    this.http = new HttpClient(backend);
  }

  load(): Promise<void> {
    return firstValueFrom(this.http.get<{ data: { root_domain: string } }>(`${environment.apiBaseUrl}/platform/config`))
      .then((res) => {
        if (res?.data?.root_domain) this.rootDomain = res.data.root_domain;
      })
      .catch(() => undefined);
  }
}
