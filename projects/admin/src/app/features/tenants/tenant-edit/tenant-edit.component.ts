import { PlatformConfigService } from '../../../core/services/platform-config.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { resolveAssetUrl } from '../../../core/utils/asset-url';
import { environment } from '../../../../environments/environment';

type ColorKey = 'primary' | 'primary_dark' | 'tint' | 'soft' | 'background' | 'text' | 'header' | 'footer';

interface Theme {
  primary: string;
  primary_dark: string;
  tint: string;
  soft: string;
  background: string;
  text: string;
  header: string;
  footer: string;
  button_shape: string;
  button_style: string;
}

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

const PRESETS: { name: string; colors: Record<ColorKey, string> }[] = [
  { name: 'Crimson', colors: { primary: '#c8102e', primary_dark: '#8b0a1e', tint: '#f9e4e7', soft: '#fdf4f5', background: '#ffffff', text: '#2a1a20', header: '#ffffff', footer: '#1b1d24' } },
  { name: 'Rose Gold', colors: { primary: '#b76e79', primary_dark: '#8a4f58', tint: '#f6e3e5', soft: '#fcf5f6', background: '#fffafa', text: '#3a2a2d', header: '#ffffff', footer: '#2b2224' } },
  { name: 'Berry', colors: { primary: '#a4135d', primary_dark: '#6e0b3e', tint: '#f7e1ec', soft: '#fdf3f8', background: '#fff7fb', text: '#2b1622', header: '#ffffff', footer: '#1e1219' } },
  { name: 'Emerald', colors: { primary: '#0f8a5f', primary_dark: '#0a5e41', tint: '#dcf2e9', soft: '#f2faf6', background: '#f7fcf9', text: '#16261f', header: '#ffffff', footer: '#14201b' } },
  { name: 'Royal Blue', colors: { primary: '#2346c8', primary_dark: '#162f8b', tint: '#e2e8fa', soft: '#f4f6fd', background: '#f8faff', text: '#1a1f33', header: '#ffffff', footer: '#151a2b' } },
  { name: 'Electric Blue', colors: { primary: '#0b5ed7', primary_dark: '#0a2a66', tint: '#dbe8ff', soft: '#f2f6fd', background: '#f5f7fb', text: '#101828', header: '#ffffff', footer: '#0b1220' } },
  { name: 'Black & Gold', colors: { primary: '#1f1f1f', primary_dark: '#000000', tint: '#f3ecdc', soft: '#faf7f0', background: '#fffdf7', text: '#1a1a1a', header: '#ffffff', footer: '#0f0f0f' } },
];

const COLOR_FIELDS: { key: ColorKey; label: string; hint: string }[] = [
  { key: 'primary', label: 'Main colour', hint: 'Buttons, prices, links' },
  { key: 'primary_dark', label: 'Dark shade', hint: 'Hover and gradients' },
  { key: 'tint', label: 'Light tint', hint: 'Chips and active items' },
  { key: 'soft', label: 'Soft background', hint: 'Cards and sections' },
  { key: 'background', label: 'Page background', hint: 'Whole website' },
  { key: 'text', label: 'Text', hint: 'Headings and body' },
  { key: 'header', label: 'Header', hint: 'Top menu bar' },
  { key: 'footer', label: 'Footer', hint: 'Footer background' },
];

const LAYOUTS_ALL = [
  { key: 'default', name: 'Default (Beauty)', text: 'Beauty & general-purpose storefront: topbar, header with search, hero, categories and product grid.' },
  { key: 'home-living', name: 'Home & Living', text: 'Lifestyle layout: full-screen photo slider, bestsellers, shop-the-look and category tiles.' },
  { key: 'minimal', name: 'Minimal Store', text: 'Clean & minimal layout: minimal header, large lifestyle hero and a product grid.' },
  { key: 'fashion', name: 'Fashion', text: 'Apparel layout: lookbook hero, new arrivals, size guide and style edit.' },
  { key: 'electro', name: 'Electro', text: 'Electronics layout: category bar, deals, product rows and brands.' },
  { key: 'grocery', name: 'Grocery Store', text: 'Fresh grocery layout: delivery bar, category pills, deal banner and quick-add cards.' },
];

interface ProvisioningStep {
  key: string;
  label: string;
  status: string;
  note?: string;
}

interface ProvisioningRun {
  status: string;
  current_step: string | null;
  error: string | null;
  steps: ProvisioningStep[];
}

interface TenantDetail {
  id: number;
  name: string;
  slug: string;
  status: string;
  provisioning?: ProvisioningRun | null;
  legal_name: string | null;
  gstin: string | null;
  email: string;
  phone: string | null;
  currency: string;
  timezone: string;
  locale: string;
  layout_template: string;
  logo_url: string | null;
  favicon_url: string | null;
  settings?: { theme?: Theme };
  /** Sent by GET /platform/tenants/:id (not by update/suspend responses) */
  domains?: { domain: string; is_primary: boolean; verified_at: string | null }[];
}

interface ModuleOption {
  key: string;
  label: string;
  group: string | null;
  description: string;
  is_core: boolean;
  is_built: boolean;
  depends_on: string[];
  enabled: boolean;
}

interface ModuleGroup {
  name: string;
  modules: ModuleOption[];
}

interface ModulesSaveResult {
  modules: ModuleOption[];
  added: string[];
}

interface DemoContentSummary {
  products: number;
  categories: number;
  brands: number;
  banners: number;
  total: number;
  usage: number;
  usage_breakdown: { label: string; count: number }[];
  blocked: boolean;
  blocked_reason: string | null;
  deleted?: { products: number; categories: number; brands: number; banners: number };
}

const CURRENCIES = ['INR', 'USD', 'AED', 'GBP', 'EUR', 'SGD'];
const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'UTC',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Los_Angeles',
];
const LOCALES = ['en-IN', 'en-US', 'en-GB', 'en-AE', 'en-SG', 'de-DE'];

@Component({
  selector: 'app-tenant-edit',
  standalone: false,
  templateUrl: './tenant-edit.component.html',
  styleUrls: ['./tenant-edit.component.scss'],
})
export class TenantEditComponent implements OnInit {
  /** Shop addresses are <slug>.<rootDomain>, as the API creates them. */
  private readonly platformConfig = inject(PlatformConfigService);
  get rootDomain(): string { return this.platformConfig.rootDomain; }
  assetUrl = resolveAssetUrl;
  readonly currencies = CURRENCIES;
  readonly timezones = TIMEZONES;
  readonly locales = LOCALES;
  readonly layouts = LAYOUTS_ALL;
  readonly presets = PRESETS;
  readonly colorFields = COLOR_FIELDS;

  private readonly fb = inject(NonNullableFormBuilder);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    legal_name: [''],
    gstin: [''],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    currency: ['INR'],
    timezone: ['Asia/Kolkata'],
    locale: ['en-IN'],
    layout_template: ['default'],
    logo_url: [''],
    favicon_url: [''],
  });

  readonly themeForm = this.fb.group({
    primary: ['#c8102e'],
    primary_dark: ['#8b0a1e'],
    tint: ['#f9e4e7'],
    soft: ['#fdf4f5'],
    background: ['#ffffff'],
    text: ['#2a1a20'],
    header: ['#ffffff'],
    footer: ['#1b1d24'],
    button_shape: ['pill'],
    button_style: ['gradient'],
  });

  private themeChanged = false;

  get previewVars(): Record<string, string> {
    const t = this.themeForm.getRawValue();
    const solid = t.button_style !== 'gradient';
    const radius = ({ pill: '999px', rounded: '10px', square: '3px' } as Record<string, string>)[t.button_shape] ?? '999px';
    return {
      '--pv-primary': t.primary,
      '--pv-dark': t.primary_dark,
      '--pv-tint': t.tint,
      '--pv-soft': t.soft,
      '--pv-bg': t.background,
      '--pv-text': t.text,
      '--pv-header': t.header,
      '--pv-footer': t.footer,
      '--pv-radius': radius,
      '--pv-btn': solid ? t.primary : `linear-gradient(135deg, ${t.primary}, ${t.primary_dark})`,
      '--pv-banner': `radial-gradient(circle at 72% 38%, ${this.shade(t.primary, 0.06)} 0%, ${this.shade(t.primary, -0.18)} 48%, ${this.shade(t.primary_dark, -0.25)} 100%)`,
    };
  }

  applyPreset(preset: { name: string; colors: Record<ColorKey, string> }): void {
    this.themeForm.patchValue(preset.colors);
    this.themeForm.markAsDirty();
  }

  setLayout(layout: string): void {
    this.form.controls.layout_template.setValue(layout);
    this.form.controls.layout_template.markAsDirty();
  }

  layoutName(key: string): string {
    return LAYOUTS_ALL.find((l) => l.key === key)?.name ?? key;
  }

  private shade(hex: string, amount: number): string {
    if (!HEX_PATTERN.test(hex)) return hex;
    const n = parseInt(hex.slice(1), 16);
    const target = amount < 0 ? 0 : 255;
    const p = Math.abs(amount);
    const ch = (v: number): string => Math.round(v + (target - v) * p).toString(16).padStart(2, '0');
    return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
  }

  tenant: TenantDetail | null = null;

  get tenantLabel(): string { return this.tenant?.name || 'Your shop'; }
  get tenantInitial(): string { return (this.tenant?.name || '?').charAt(0).toUpperCase(); }
  modules: ModuleOption[] = [];
  selectedModules = new Set<string>();
  loading = true;
  saving = false;
  errorMessage = '';
  successMessage = '';

  private readonly tenantId: number;

  get moduleGroups(): ModuleGroup[] {
    const map = new Map<string, ModuleOption[]>();
    for (const module of this.modules) {
      const name = module.group || 'Other';
      const group = map.get(name) || [];
      group.push(module);
      map.set(name, group);
    }
    return Array.from(map, ([name, modules]) => ({ name, modules }));
  }

  get selectedModuleCount(): number {
    return this.selectedModules.size;
  }

  get canEditProfile(): boolean {
    return this.auth.hasPermission('tenants', 'update');
  }

  get canEditModules(): boolean {
    return this.auth.hasPermission('tenant_modules', 'update');
  }

  get canSuspend(): boolean {
    return this.auth.hasPermission('tenants', 'suspend');
  }

  /** Always-on modules, shown as one strip instead of a checklist. */
  get coreModules(): ModuleOption[] {
    return this.modules.filter((module) => module.is_core);
  }

  /** Optional modules by group, for the switches. */
  get optionalGroups(): ModuleGroup[] {
    return this.moduleGroups
      .map((group) => ({ ...group, modules: group.modules.filter((module) => !module.is_core) }))
      .filter((group) => group.modules.length > 0);
  }

  groupSelectedCount(group: ModuleGroup): number {
    return group.modules.filter((module) => this.selectedModules.has(module.key)).length;
  }

  /** Unsaved profile, module or theme changes (enables the save bar). */
  get dirty(): boolean {
    return this.form.dirty || this.modulesChanged || this.themeForm.dirty;
  }

  get storefrontUrl(): string {
    const slug = this.tenant?.slug || '';
    if (!environment.production) return `${environment.storefrontUrl}/?tenant=${encodeURIComponent(slug)}`;
    // The shop's real address from the Domains screen, not a guess from the slug
    return `https://${this.primaryDomain || `${slug}.${this.rootDomain}`}`;
  }

  /** Kept from the first load: update/suspend responses do not include domains. */
  primaryDomain: string | null = null;

  private rememberPrimaryDomain(tenant: TenantDetail): void {
    if (!tenant.domains) return;
    const verified = tenant.domains.filter((d) => d.verified_at);
    this.primaryDomain = (verified.find((d) => d.is_primary) || verified[0])?.domain ?? null;
  }

  showSuspend = false;
  suspendReason = '';
  statusBusy = false;
  statusError = '';

  provisioningBusy = false;
  provisioningError = '';
  inviteUrl = '';
  inviteBusy = false;

  // Home & Living starter catalogue (products/categories/brands/banners with is_demo = 1)
  demoSummary: DemoContentSummary | null = null;
  demoLoading = false;
  demoBusy = false;
  demoConfirm = false;
  demoError = '';
  demoNotice = '';

  get provisioningFailed(): boolean {
    return this.tenant?.status === 'provisioning_failed';
  }

  get provisioningStep(): string {
    const run = this.tenant?.provisioning;
    const step = run?.current_step;
    if (!step) return 'setup';
    return (run?.steps || []).find((s) => s.key === step)?.label || step;
  }

  get canRetryProvisioning(): boolean {
    return this.auth.hasPermission('provisioning', 'retry');
  }

  private modulesChanged = false;

  constructor(
    private api: ApiService,
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
  ) {
    this.tenantId = Number(this.route.snapshot.paramMap.get('id'));
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      tenant: this.api.get<TenantDetail>(`/platform/tenants/${this.tenantId}`),
      modules: this.api.get<ModuleOption[]>(`/platform/tenants/${this.tenantId}/modules`),
    }).subscribe({
      next: ({ tenant, modules }) => {
        this.tenant = tenant;
        this.rememberPrimaryDomain(tenant);
        this.modules = modules;
        this.selectedModules = new Set(
          modules.filter((module) => !module.is_core && module.enabled).map((module) => module.key),
        );
        this.form.patchValue({
          name: tenant.name,
          legal_name: tenant.legal_name || '',
          gstin: tenant.gstin || '',
          email: tenant.email,
          phone: tenant.phone || '',
          currency: tenant.currency,
          timezone: tenant.timezone,
          locale: tenant.locale,
          layout_template: tenant.layout_template,
          logo_url: tenant.logo_url || '',
          favicon_url: tenant.favicon_url || '',
        });
        const theme = tenant.settings?.theme;
        if (theme) {
          this.themeForm.patchValue({
            primary: theme.primary || '#c8102e',
            primary_dark: theme.primary_dark || '#8b0a1e',
            tint: theme.tint || '#f9e4e7',
            soft: theme.soft || '#fdf4f5',
            background: theme.background || '#ffffff',
            text: theme.text || '#2a1a20',
            header: theme.header || '#ffffff',
            footer: theme.footer || '#1b1d24',
            button_shape: theme.button_shape || 'pill',
            button_style: theme.button_style || 'gradient',
          });
        }
        this.loading = false;
        this.loadDemoContent();
      },
      error: (error: HttpErrorResponse) => {
        this.loading = false;
        this.errorMessage = error.error?.message || 'Could not load this shop.';
      },
    });
  }

  isModuleSelected(module: ModuleOption): boolean {
    return module.is_core || this.selectedModules.has(module.key);
  }

  toggleModule(module: ModuleOption): void {
    if (!this.canEditModules || module.is_core || !module.is_built) return;

    this.modulesChanged = true;
    if (this.selectedModules.has(module.key)) {
      // Switching a module off also switches off the modules that need it
      // (the server re-adds dependencies, so leaving them on would undo this)
      const off = [module.key];
      while (off.length) {
        const key = off.pop()!;
        this.selectedModules.delete(key);
        for (const row of this.modules) {
          if (this.selectedModules.has(row.key) && row.depends_on.includes(key)) off.push(row.key);
        }
      }
    } else {
      this.selectedModules.add(module.key);
      for (const dependency of module.depends_on) this.selectedModules.add(dependency);
    }
  }

  requiresLabel(module: ModuleOption): string {
    return module.depends_on
      .map((key) => this.modules.find((row) => row.key === key)?.label || key)
      .join(', ');
  }

  save(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    forkJoin({
      tenant: this.api.patch<TenantDetail>(`/platform/tenants/${this.tenantId}`, this.form.getRawValue()),
      modules: this.api.put<ModulesSaveResult>(`/platform/tenants/${this.tenantId}/modules`, {
        modules: Array.from(this.selectedModules),
      }),
      theme: this.api.put<Theme>(`/platform/tenants/${this.tenantId}/settings/theme`, this.themeForm.getRawValue()),
    }).subscribe({
      next: ({ tenant, modules }) => {
        this.tenant = tenant;
        this.modules = modules.modules;
        this.selectedModules = new Set(
          modules.modules.filter((module) => !module.is_core && module.enabled).map((module) => module.key),
        );
        this.saving = false;
        this.modulesChanged = false;
        this.themeChanged = false;
        this.form.markAsPristine();
        this.themeForm.markAsPristine();
        this.successMessage = 'Shop profile, theme and module access saved.';
      },
      error: (error: HttpErrorResponse) => {
        this.saving = false;
        this.errorMessage = error.error?.message || 'Could not save this shop.';
      },
    });
  }

  back(): void {
    void this.router.navigate(['/platform/tenants']);
  }

  loadDemoContent(): void {
    this.demoLoading = true;
    this.demoError = '';
    this.api.get<DemoContentSummary>(`/platform/tenants/${this.tenantId}/demo-content`).subscribe({
      next: (summary) => {
        this.demoSummary = summary;
        this.demoLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.demoLoading = false;
        this.demoError = error.error?.message || 'Could not check the demo catalogue.';
      },
    });
  }

  startRemoveDemo(): void {
    if (!this.canEditProfile || this.demoBusy || !this.demoSummary || this.demoSummary.blocked) return;
    this.demoConfirm = true;
    this.demoError = '';
    this.demoNotice = '';
  }

  cancelRemoveDemo(): void {
    if (this.demoBusy) return;
    this.demoConfirm = false;
  }

  removeDemoCatalogue(): void {
    if (!this.canEditProfile || this.demoBusy || !this.demoSummary || this.demoSummary.blocked) return;
    this.demoBusy = true;
    this.demoError = '';
    this.demoNotice = '';
    this.api.delete<DemoContentSummary>(`/platform/tenants/${this.tenantId}/demo-content`).subscribe({
      next: (summary) => {
        const d = summary.deleted || { products: 0, categories: 0, brands: 0, banners: 0 };
        this.demoSummary = summary;
        this.demoBusy = false;
        this.demoConfirm = false;
        this.demoNotice = `Removed ${d.products} products, ${d.categories} categories, ${d.brands} brands and ${d.banners} banners.`;
      },
      error: (error: HttpErrorResponse) => {
        this.demoBusy = false;
        this.demoConfirm = false;
        this.loadDemoContent();
        this.demoError = error.error?.message || 'Could not remove the demo catalogue.';
      },
    });
  }

  startSuspend(): void {
    this.showSuspend = true;
    this.suspendReason = '';
    this.statusError = '';
  }

  cancelSuspend(): void {
    if (this.statusBusy) return;
    this.showSuspend = false;
  }

  confirmSuspend(): void {
    const reason = this.suspendReason.trim();
    if (reason.length < 10) {
      this.statusError = 'Enter a reason of at least 10 characters.';
      return;
    }

    this.statusBusy = true;
    this.statusError = '';

    this.api.post<TenantDetail>(`/platform/tenants/${this.tenantId}/suspend`, { reason }).subscribe({
      next: (tenant) => {
        this.tenant = tenant;
        this.statusBusy = false;
        this.showSuspend = false;
        this.successMessage = 'Shop suspended. Storefront and shop admin are unavailable.';
      },
      error: (error: HttpErrorResponse) => {
        this.statusBusy = false;
        this.statusError = error.error?.message || 'Could not suspend this shop.';
      },
    });
  }

  activate(): void {
    this.statusBusy = true;
    this.statusError = '';

    this.api.post<TenantDetail>(`/platform/tenants/${this.tenantId}/activate`).subscribe({
      next: (tenant) => {
        this.tenant = tenant;
        this.statusBusy = false;
        this.successMessage = 'Shop activated. Storefront and shop admin are available again.';
      },
      error: (error: HttpErrorResponse) => {
        this.statusBusy = false;
        this.errorMessage = error.error?.message || 'Could not activate this shop.';
      },
    });
  }

  resendOwnerInvite(): void {
    if (this.inviteBusy || !this.canEditProfile) return;
    this.inviteBusy = true;
    this.provisioningError = '';
    this.inviteUrl = '';

    this.api
      .post<{ username: string; url: string; expires_in_days: number; email: { sent: boolean; reason?: string } }>(
        `/platform/tenants/${this.tenantId}/owner/invite`,
      )
      .subscribe({
        next: (result) => {
          this.inviteBusy = false;
          this.inviteUrl = result.url;
          this.successMessage = result.email?.sent
            ? 'Owner invite emailed.'
            : `Invite link created; email not sent (${result.email?.reason || 'email is not configured'}). Copy the link below.`;
        },
        error: (error: HttpErrorResponse) => {
          this.inviteBusy = false;
          this.provisioningError = error.error?.message || 'Could not create the owner invite.';
        },
      });
  }

  retryProvisioning(): void {
    if (this.provisioningBusy) return;
    this.provisioningBusy = true;
    this.provisioningError = '';
    this.inviteUrl = '';
    this.successMessage = '';

    this.api
      .post<{ tenant: TenantDetail; run: ProvisioningRun; invite?: { url?: string } | null }>(
        `/platform/tenants/${this.tenantId}/provision`,
      )
      .subscribe({
        next: (result) => {
          this.provisioningBusy = false;
          this.tenant = result.tenant;
          this.inviteUrl = result.invite?.url || '';
          if (result.tenant.status === 'active') {
            this.successMessage = 'Shop setup completed. Copy the owner invite link below if email is not configured.';
            this.load();
          } else {
            this.tenant = { ...result.tenant, provisioning: result.run };
            this.provisioningError = result.run.error || 'Setup failed again. Check the failed step and retry.';
          }
        },
        error: (error: HttpErrorResponse) => {
          this.provisioningBusy = false;
          const result = error.error?.data as { tenant?: TenantDetail; run?: ProvisioningRun } | undefined;
          if (result?.tenant) {
            this.tenant = { ...result.tenant, provisioning: result.run || null };
          }
          this.provisioningError = result?.run?.error || error.error?.message || 'Could not retry shop setup.';
        },
      });
  }
}
