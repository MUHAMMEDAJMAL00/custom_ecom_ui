import { PlatformConfigService } from '../../../core/services/platform-config.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  Validators,
} from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TenantDetail, TenantDomain } from '../../../core/models/tenant.model';
import { ApiService } from '../../../core/services/api.service';

const DOMAIN_PATTERN = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
// Same rule as the API (shop slug shape)
const SUBDOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

@Component({
  selector: 'app-tenant-domains',
  standalone: false,
  templateUrl: './tenant-domains.component.html',
  styleUrls: ['./tenant-domains.component.scss'],
})
export class TenantDomainsComponent implements OnInit {
  tenantId = 0;
  tenant: TenantDetail | null = null;

  readonly form: FormGroup<{ domain: FormControl<string> }>;
  readonly subForm: FormGroup<{ label: FormControl<string> }>;
  readonly editControl: FormControl<string>;

  loading = true;
  errorMessage = '';
  successMessage = '';

  adding = false;
  addingSub = false;
  /** Subdomain row being renamed */
  editingId: number | null = null;
  actionId: number | null = null;
  actionError = '';

  /** Shop addresses are <slug>.<rootDomain>, as the API creates them. */
  private readonly platformConfig = inject(PlatformConfigService);
  get rootDomain(): string { return this.platformConfig.rootDomain; }

  constructor(
    private fb: NonNullableFormBuilder,
    private route: ActivatedRoute,
    private api: ApiService,
  ) {
    this.form = this.fb.group({
      domain: ['', [Validators.required, Validators.pattern(DOMAIN_PATTERN)]],
    });
    this.subForm = this.fb.group({
      label: ['', [Validators.required, Validators.pattern(SUBDOMAIN_PATTERN)]],
    });
    this.editControl = this.fb.control('', [Validators.required, Validators.pattern(SUBDOMAIN_PATTERN)]);
  }

  ngOnInit(): void {
    this.tenantId = parseInt(this.route.snapshot.paramMap.get('id') || '0', 10);
    this.load();
  }

  get subdomain(): TenantDomain | null {
    return this.tenant?.domains.find((domain) => domain.type === 'subdomain') ?? null;
  }

  get customDomains(): TenantDomain[] {
    return this.tenant?.domains.filter((domain) => domain.type !== 'subdomain') ?? [];
  }

  get primaryDomain(): TenantDomain | null {
    return this.tenant?.domains.find((domain) => domain.is_primary) ?? null;
  }

  get publicBase(): string {
    const domain = this.primaryDomain?.domain;
    return domain ? `https://${domain}` : '';
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api.get<TenantDetail>(`/platform/tenants/${this.tenantId}`).subscribe({
      next: (tenant) => {
        this.tenant = tenant;
        this.loading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.loading = false;
        this.errorMessage = error.error?.message || 'Could not load this shop.';
      },
    });
  }

  addDomain(): void {
    this.actionError = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.adding = true;
    const domain = this.form.controls.domain.value.trim().toLowerCase();

    this.api.post<TenantDomain>(`/platform/tenants/${this.tenantId}/domains`, { domain }).subscribe({
      next: () => {
        this.adding = false;
        this.form.reset();
        this.successMessage = `${domain} added. Add the DNS records below, then verify.`;
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.adding = false;
        this.actionError = error.error?.message || 'Could not add this domain.';
      },
    });
  }

  /** Adds <label>.<rootDomain>; the platform owns that DNS, so it works without verification. */
  addSubdomain(): void {
    this.actionError = '';
    this.successMessage = '';
    if (this.subForm.invalid) {
      this.subForm.markAllAsTouched();
      return;
    }
    this.addingSub = true;
    const domain = `${this.subForm.controls.label.value.trim().toLowerCase()}.${this.rootDomain}`;
    this.api.post<TenantDomain>(`/platform/tenants/${this.tenantId}/domains`, { domain }).subscribe({
      next: () => {
        this.addingSub = false;
        this.subForm.reset();
        this.successMessage = `${domain} added. It opens this shop once DNS and SSL exist for it.`;
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.addingSub = false;
        this.actionError = error.error?.message || 'Could not add this subdomain.';
      },
    });
  }

  /** "electronics" from "electronics.<rootDomain>" (empty for a name outside the platform domain). */
  labelOf(domain: TenantDomain): string {
    const suffix = `.${this.rootDomain}`;
    return domain.domain.endsWith(suffix) ? domain.domain.slice(0, -suffix.length) : '';
  }

  startEdit(domain: TenantDomain): void {
    this.actionError = '';
    this.successMessage = '';
    this.editingId = domain.id;
    this.editControl.reset(this.labelOf(domain));
  }

  cancelEdit(): void {
    this.editingId = null;
  }

  saveEdit(domain: TenantDomain): void {
    if (this.editControl.invalid) {
      this.editControl.markAsTouched();
      return;
    }
    const subdomain = this.editControl.value.trim().toLowerCase();
    const next = `${subdomain}.${this.rootDomain}`;
    if (next === domain.domain) {
      this.editingId = null;
      return;
    }
    if (!window.confirm(`Change ${domain.domain} to ${next}?\n\nThe old address stops opening this shop straight away.`)) return;
    this.runAction(domain.id, () =>
      this.api.patch<TenantDomain>(`/platform/tenants/${this.tenantId}/domains/${domain.id}`, { subdomain }),
    () => {
      this.editingId = null;
      this.successMessage = `Subdomain changed to ${next}.`;
    });
  }

  isEditInvalid(): boolean {
    return this.editControl.invalid && (this.editControl.dirty || this.editControl.touched);
  }

  isSubInvalid(): boolean {
    const control = this.subForm.controls.label;
    return control.invalid && (control.dirty || control.touched);
  }

  verify(domain: TenantDomain): void {
    this.runAction(domain.id, () =>
      this.api.post<TenantDomain>(
        `/platform/tenants/${this.tenantId}/domains/${domain.id}/verify`,
      ),
    );
  }

  makePrimary(domain: TenantDomain): void {
    this.runAction(domain.id, () =>
      this.api.patch<TenantDomain>(
        `/platform/tenants/${this.tenantId}/domains/${domain.id}`,
        { is_primary: true },
      ),
    );
  }

  remove(domain: TenantDomain): void {
    if (!window.confirm(`Remove ${domain.domain} from this shop?\n\nThe address stops opening this shop and can be given to another shop.`)) return;
    this.runAction(domain.id, () =>
      this.api.delete<{ message: string }>(
        `/platform/tenants/${this.tenantId}/domains/${domain.id}`,
      ),
    () => (this.successMessage = `${domain.domain} removed.`));
  }

  dnsRecords(domain: TenantDomain): { type: string; name: string; value: string }[] {
    if (domain.type === 'subdomain') return [];
    return [
      { type: 'CNAME', name: domain.domain, value: `tenants.${this.rootDomain}` },
      {
        type: 'TXT',
        name: `_platform-verify.${domain.domain}`,
        value: domain.verify_token || 'generated after adding the domain',
      },
    ];
  }

  isInvalid(): boolean {
    const control = this.form.controls.domain;
    return control.invalid && (control.dirty || control.touched);
  }

  statusLabel(domain: TenantDomain): string {
    if (domain.verified_at) return 'Verified';
    return 'Pending DNS';
  }

  private runAction(id: number, action: () => Observable<unknown>, done?: () => void): void {
    this.actionId = id;
    this.actionError = '';
    this.successMessage = '';

    action().subscribe({
      next: () => {
        this.actionId = null;
        done?.();
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.actionId = null;
        this.actionError = error.error?.message || 'The domain action failed.';
      },
    });
  }
}
