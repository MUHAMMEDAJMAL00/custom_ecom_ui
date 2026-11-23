import { Component, HostBinding, Input } from '@angular/core';
import { Router } from '@angular/router';
import { StoreCategory, StorefrontBootstrap } from '../../core/models/storefront.model';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { StorefrontApiService } from '../../core/services/storefront-api.service';

/**
 * Home & Living footer. Texts, social links and the newsletter block come from
 * Website → Home Sections (Footer, Newsletter); the built-in copy is only a fallback.
 */
@Component({
  standalone: false,
  selector: 'app-home-living-footer',
  templateUrl: './home-living-footer.component.html',
  styleUrls: ['./home-living-footer.component.scss'],
})
export class HomeLivingFooterComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categories: StoreCategory[] = [];

  /** Website → Home Sections → Footer: switched off hides it on every page. */
  @HostBinding('style.display') get footerDisplay(): string | null {
    return this.bootstrap?.hidden_sections?.includes('footer') ? 'none' : null;
  }

  email = '';
  state: 'idle' | 'sending' | 'done' | 'error' = 'idle';
  message = '';

  constructor(private nav: ShopNavService, private router: Router, private api: StorefrontApiService) {}

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'Shop'; }
  get shopCats(): StoreCategory[] { return this.categories.slice(0, 5); }
  get wishlistEnabled(): boolean { return this.bootstrap.features['wishlist'] === true; }
  get currentYear(): number { return new Date().getFullYear(); }

  // ── Footer section ──
  get footer() { return this.bootstrap?.site?.footer; }
  get label(): string { return this.footer?.eyebrow ?? 'Furniture & décor for considered living'; }
  get about(): string {
    return this.footer?.subtitle || this.bootstrap.seo.description || 'Timeless, thoughtfully crafted furniture and décor for every room.';
  }
  get hours(): string { return this.footer?.highlight ?? 'Mon–Sat, 10am – 7pm'; }
  get extraLine(): string { return this.footer?.title ?? 'Free delivery over ₹1,999'; }
  get note(): string { return this.footer?.cta_label ?? 'Thoughtfully made · Delivered with care'; }
  get socials(): { icon: string; label: string; url: string }[] {
    return (this.footer?.items ?? [])
      .filter((i) => !!i.link_url)
      .map((i) => ({ icon: i.icon || 'bi-link-45deg', label: i.title, url: i.link_url! }));
  }
  isExternal(url: string): boolean { return /^(https?:|mailto:|tel:)/i.test(url); }
  openLink(url: string): void { this.nav.open({ url }); }

  // ── Newsletter section (hidden when switched off or when the shop has no newsletter module) ──
  get news() { return this.bootstrap?.site?.newsletter; }
  get showNews(): boolean {
    return this.bootstrap?.features?.['newsletter'] !== false && !this.bootstrap?.hidden_sections?.includes('newsletter');
  }
  get newsEyebrow(): string { return this.news?.eyebrow ?? 'The newsletter'; }
  get newsTitle(): string { return this.news?.title || 'Considered living, delivered quietly.'; }
  get newsText(): string { return this.news?.subtitle ?? 'New collections, styling notes and private offers — no noise.'; }
  get newsNote(): string { return this.news?.highlight ?? 'No spam. Unsubscribe anytime.'; }
  get newsButton(): string { return this.news?.cta_label || 'Subscribe'; }

  subscribe(event: Event): void {
    event.preventDefault();
    const email = this.email.trim();
    if (!email || this.state === 'sending') return;
    this.state = 'sending';
    this.message = '';
    this.api.newsletter(this.bootstrap?.tenant?.slug || '', email).subscribe({
      next: (res) => {
        this.state = 'done';
        this.message = res?.message || 'Thanks for subscribing.';
        this.email = '';
      },
      error: (err) => {
        this.state = 'error';
        this.message = err.error?.message || 'Could not subscribe. Please try again.';
      },
    });
  }

  go(url: string): void { void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.nav.open({ categoryId: cat.id }); }
  backToTop(): void { window.scrollTo({ top: 0, behavior: 'smooth' }); }
}
