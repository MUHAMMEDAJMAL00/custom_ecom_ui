import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, inject } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { environment } from '../../../environments/environment';
import { ApiService } from '../../core/services/api.service';

export interface PreviewLayout {
  key: string;
  name: string;
}

interface LayoutDemo {
  layout: string;
  slug: string | null;
  name: string | null;
}

/** Storefront pages the preview can jump to (paths of the storefront router). */
const PAGES = [
  { label: 'Home', path: '' },
  { label: 'All products', path: 'catalog' },
  { label: 'Brands', path: 'catalog/brands' },
  { label: 'Cart', path: 'cart' },
  { label: 'Wishlist', path: 'wishlist' },
  { label: 'Sign in', path: 'login' },
  { label: 'Sign up', path: 'signup' },
];

/**
 * Full-screen preview of the REAL storefront for each layout, using one demo shop per
 * layout (GET /platform/tenants/layout-demos). Every page is live and clickable.
 *
 * Production: the storefront copy built with base href /preview/ on the admin site, where
 * the API picks the shop from ?tenant= (ADMIN_HOSTS). Locally: the storefront dev server.
 */
@Component({
  selector: 'app-storefront-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './storefront-preview.component.html',
  styleUrls: ['./storefront-preview.component.scss'],
})
export class StorefrontPreviewComponent implements OnInit, OnChanges, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly host = inject(ElementRef<HTMLElement>);
  private previousOverflow = '';

  /** Layouts shown as tabs, in this order. */
  @Input() layouts: PreviewLayout[] = [];
  /** Layout opened first (usually the one selected in the form). */
  @Input() layout = 'default';
  @Output() closed = new EventEmitter<void>();
  /** Fired when "Use this layout" is clicked. */
  @Output() chosen = new EventEmitter<string>();

  readonly pages = PAGES;
  active = 'default';
  page = '';
  device: 'desktop' | 'tablet' | 'mobile' = 'desktop';

  loading = true;
  error = '';
  private demos = new Map<string, LayoutDemo>();
  /** Bumped to force the iframe to reload the same URL. */
  private nonce = 0;
  frameUrl: SafeResourceUrl | null = null;
  plainUrl = '';

  ngOnInit(): void {
    // Move to <body>: page wrappers with transform/overflow would otherwise trap the
    // fixed overlay inside the content area instead of covering the whole screen.
    document.body.appendChild(this.host.nativeElement);
    this.previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    this.active = this.layout;
    this.api.get<LayoutDemo[]>('/platform/tenants/layout-demos').subscribe({
      next: (rows) => {
        this.demos = new Map(rows.map((r) => [r.layout, r]));
        this.loading = false;
        this.refreshUrl();
      },
      error: () => {
        this.loading = false;
        this.error = 'Could not load the demo shops.';
      },
    });
  }

  ngOnDestroy(): void {
    document.body.style.overflow = this.previousOverflow;
    this.host.nativeElement.remove();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['layout'] && !changes['layout'].firstChange) this.select(this.layout);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  /** Shop shown for the active layout: its own demo shop, else any shop (borrowed data). */
  get demo(): LayoutDemo | null {
    const own = this.demos.get(this.active);
    if (own?.slug) return own;
    return this.demos.get('default')?.slug ? this.demos.get('default')! : [...this.demos.values()].find((d) => d.slug) ?? null;
  }

  /** True when the active layout has no shop of its own and borrows another shop's data. */
  get borrowed(): boolean {
    return !!this.demo && !this.demos.get(this.active)?.slug;
  }

  get activeName(): string {
    return this.layouts.find((l) => l.key === this.active)?.name ?? this.active;
  }

  select(layout: string): void {
    this.active = layout;
    this.page = '';
    this.refreshUrl();
  }

  goTo(path: string): void {
    this.page = path;
    this.refreshUrl();
  }

  reload(): void {
    this.nonce++;
    this.refreshUrl();
  }

  private refreshUrl(): void {
    const slug = this.demo?.slug;
    if (!slug) {
      this.frameUrl = null;
      this.plainUrl = '';
      return;
    }
    // Production: same-origin copy at /preview/. Locally: the storefront dev server.
    const base = environment.production ? '/preview/' : `${environment.storefrontUrl.replace(/\/+$/, '')}/`;
    // layout= makes the storefront render this layout even when the shop uses another one.
    const query = `tenant=${encodeURIComponent(slug)}&layout=${encodeURIComponent(this.active)}${this.nonce ? `&r=${this.nonce}` : ''}`;
    this.plainUrl = `${base}${this.page}?${query}`;
    this.frameUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.plainUrl);
  }
}
