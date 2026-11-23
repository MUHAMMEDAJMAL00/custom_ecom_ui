import { Component, HostBinding, HostListener, Input } from '@angular/core';
import { Router } from '@angular/router';
import { StoreCategory, StorefrontBootstrap } from '../../core/models/storefront.model';
import { CartService } from '../../core/services/cart.service';
import { CustomerAuthService } from '../../core/services/customer-auth.service';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { resolveImageUrl } from '../../core/utils/image.util';

@Component({
  standalone: false,
  selector: 'app-home-living-header',
  templateUrl: './home-living-header.component.html',
  styleUrls: ['./home-living-header.component.scss'],
})
export class HomeLivingHeaderComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categories: StoreCategory[] = [];
  /** Transparent over the home hero until the page is scrolled. */
  @Input() @HostBinding('class.is-overlay') overlay = false;

  searchTerm = '';
  menuOpen = false;
  scrolled = false;

  constructor(
    private nav: ShopNavService,
    private router: Router,
    readonly cart: CartService,
    readonly wishlist: WishlistService,
    readonly auth: CustomerAuthService,
  ) {}

  @HostBinding('class.is-solid') get solid(): boolean { return !this.overlay || this.scrolled || this.menuOpen; }

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 40;
  }

  // ── Top bar: Website → Home Sections → Announcement bar ──
  @HostBinding('class.no-announce') get noAnnounce(): boolean {
    return !!this.bootstrap?.hidden_sections?.includes('announcement');
  }
  get announce() { return this.bootstrap?.site?.announcement; }
  get announceText(): string { return this.announce ? this.announce.title || '' : 'Free delivery on orders above ₹999'; }
  get announceLinkLabel(): string { return this.announce ? this.announce.cta_label || '' : 'Track order'; }
  openAnnounceLink(): void {
    const a = this.announce;
    this.menuOpen = false;
    if (a?.category_id) this.nav.open({ categoryId: a.category_id });
    else this.nav.open({ url: a?.link_url || '/my-orders' });
  }

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'Shop'; }
  get navCats(): StoreCategory[] { return this.categories.slice(0, 5); }
  get wishlistEnabled(): boolean { return this.bootstrap.features['wishlist'] === true; }
  private get path(): string { return this.router.url.split(/[?#]/)[0]; }
  get onHome(): boolean { return this.path === '/' || this.path === ''; }
  get onCatalog(): boolean { return this.path === '/catalog'; }

  isActive(cat: StoreCategory): boolean { return this.path === `/catalog/category/${cat.slug}`; }
  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  home(): void { this.menuOpen = false; this.nav.home(); }
  go(url: string): void { this.menuOpen = false; void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.menuOpen = false; this.nav.open({ categoryId: cat.id }); }
  openAccount(): void { this.go(this.auth.isLoggedIn ? '/account' : '/login'); }

  search(): void {
    if (!this.searchTerm.trim()) return;
    this.menuOpen = false;
    this.nav.search(this.searchTerm);
  }
}
