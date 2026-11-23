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
  selector: 'app-minimal-header',
  templateUrl: './minimal-header.component.html',
  styleUrls: ['./minimal-header.component.scss'],
})
export class MinimalHeaderComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categories: StoreCategory[] = [];

  searchTerm = '';
  searchOpen = false;
  menuOpen = false;
  @HostBinding('class.is-scrolled') scrolled = false;

  constructor(
    private nav: ShopNavService,
    private router: Router,
    readonly cart: CartService,
    readonly wishlist: WishlistService,
    readonly auth: CustomerAuthService,
  ) {}

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled = window.scrollY > 10;
  }

  // ── Announcement bar: Website → Home Sections → Announcement bar ──
  @HostBinding('class.no-announce') get noAnnounce(): boolean {
    return !!this.bootstrap?.hidden_sections?.includes('announcement');
  }
  get announce() { return this.bootstrap?.site?.announcement; }
  get announceText(): string { return this.announce ? this.announce.title || '' : 'Free shipping over ₹999  ·  Easy 7-day returns'; }
  get announceLinkLabel(): string { return this.announce ? this.announce.cta_label || '' : 'Track order'; }
  openAnnounceLink(): void {
    const a = this.announce;
    this.close();
    if (a?.category_id) this.nav.open({ categoryId: a.category_id });
    else this.nav.open({ url: a?.link_url || '/my-orders' });
  }

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'Shop'; }
  get navCats(): StoreCategory[] { return this.categories.slice(0, 4); }
  get wishlistEnabled(): boolean { return this.bootstrap.features['wishlist'] === true; }
  private get path(): string { return this.router.url.split(/[?#]/)[0]; }
  get onCatalog(): boolean { return this.path === '/catalog'; }

  isActive(cat: StoreCategory): boolean { return this.path === `/catalog/category/${cat.slug}`; }
  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  home(): void { this.close(); this.nav.home(); }
  go(url: string): void { this.close(); void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.close(); this.nav.open({ categoryId: cat.id }); }
  openAccount(): void { this.go(this.auth.isLoggedIn ? '/account' : '/login'); }

  toggleSearch(input: HTMLInputElement): void {
    this.searchOpen = !this.searchOpen;
    if (this.searchOpen) setTimeout(() => input.focus());
  }

  search(): void {
    if (!this.searchTerm.trim()) return;
    this.close();
    this.nav.search(this.searchTerm);
  }

  private close(): void {
    this.menuOpen = false;
    this.searchOpen = false;
  }
}
