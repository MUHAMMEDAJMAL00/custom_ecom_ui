import { Component, HostBinding, Input } from '@angular/core';
import { Router } from '@angular/router';
import { StoreCategory, StorefrontBootstrap } from '../../core/models/storefront.model';
import { ShopNavService } from '../../core/services/shop-nav.service';

@Component({
  standalone: false,
  selector: 'app-minimal-footer',
  templateUrl: './minimal-footer.component.html',
  styleUrls: ['./minimal-footer.component.scss'],
})
export class MinimalFooterComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categories: StoreCategory[] = [];

  /** Website → Home Sections → Footer: switched off hides it on every page. */
  @HostBinding('style.display') get footerDisplay(): string | null {
    return this.bootstrap?.hidden_sections?.includes('footer') ? 'none' : null;
  }

  constructor(private nav: ShopNavService, private router: Router) {}

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'Shop'; }
  get shopCats(): StoreCategory[] { return this.categories.slice(0, 5); }
  get wishlistEnabled(): boolean { return this.bootstrap.features['wishlist'] === true; }
  get currentYear(): number { return new Date().getFullYear(); }

  // ── Copy from Website → Home Sections → Footer (built-in text until the shop edits it) ──
  get footer() { return this.bootstrap?.site?.footer; }
  get label(): string { return this.footer?.eyebrow ?? 'Considered essentials'; }
  get about(): string {
    return this.footer?.subtitle || this.bootstrap.seo.description || 'Fewer, better things — chosen for the everyday and made to be kept.';
  }
  get hours(): string { return this.footer?.highlight ?? 'Mon–Sat, 10am – 7pm'; }
  get note(): string { return this.footer?.cta_label ?? 'Secure checkout · Easy 7-day returns'; }

  /** Social links are cards on the Footer section (icon + link); none means no icons. */
  get socials(): { icon: string; label: string; url: string }[] {
    return (this.footer?.items ?? [])
      .filter((i) => !!i.link_url)
      .map((i) => ({ icon: i.icon || 'bi-link-45deg', label: i.title, url: i.link_url! }));
  }
  isExternal(url: string): boolean { return /^https?:\/\//i.test(url) || url.startsWith('mailto:'); }
  openLink(url: string): void { this.nav.open({ url }); }

  go(url: string): void { void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.nav.open({ categoryId: cat.id }); }
  top(): void { window.scrollTo({ top: 0, behavior: 'smooth' }); }
}
