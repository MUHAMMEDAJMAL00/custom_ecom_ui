import { Component, HostListener, Input, NgZone, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { StoreCategory, StoreProduct, StorefrontBootstrap } from '../../core/models/storefront.model';
import { CartService } from '../../core/services/cart.service';
import { CustomerAuthService } from '../../core/services/customer-auth.service';
import { ShopContextService } from '../../core/services/shop-context.service';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { StorefrontApiService } from '../../core/services/storefront-api.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { resolveImageUrl } from '../../core/utils/image.util';

/** Width of the hover dropdown; keep in sync with .fh-mega in the stylesheet. */
const MEGA_WIDTH = 520;
/** Scroll thresholds with hysteresis, so the header does not shrink/expand repeatedly. */
const SCROLL_ON = 36;
const SCROLL_OFF = 12;

/**
 * Fashion template header: utility bar, logo + category search + account/wishlist/cart,
 * and a category bar with an "All categories" menu (sub-categories included).
 */
@Component({
  selector: 'app-fashion-header',
  standalone: false,
  templateUrl: './fashion-header.component.html',
  styleUrls: ['./fashion-header.component.scss'],
})
export class FashionHeaderComponent implements OnInit, OnDestroy {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categories: StoreCategory[] = [];

  searchTerm = '';
  searchCategory = '';
  allOpen = false;
  menuOpen = false;
  openParent: number | null = null;
  scrolled = false;


  // Category bar hover dropdown
  hoverCat: StoreCategory | null = null;
  megaLeft = 0;
  /** A few products per category slug, loaded the first time it is hovered. */
  catProducts: Record<string, StoreProduct[]> = {};
  private openTimer?: ReturnType<typeof setTimeout>;
  private closeTimer?: ReturnType<typeof setTimeout>;

  constructor(
    private nav: ShopNavService,
    private router: Router,
    private api: StorefrontApiService,
    private shop: ShopContextService,
    private zone: NgZone,
    readonly auth: CustomerAuthService,
    readonly cart: CartService,
    readonly wishlist: WishlistService,
  ) {}

  // ── Top bar: Website → Home Sections → Announcement bar ──
  get noAnnounce(): boolean { return !!this.bootstrap?.hidden_sections?.includes('announcement'); }
  get announce() { return this.bootstrap?.site?.announcement; }
  get announceText(): string {
    return this.announce ? this.announce.title || '' : `Free delivery on orders above ${this.bootstrap.tenant.currency} 999`;
  }
  get announceLinkLabel(): string { return this.announce ? this.announce.cta_label || '' : 'Track order'; }
  openAnnounceLink(): void {
    const a = this.announce;
    if (a?.category_id) this.nav.open({ categoryId: a.category_id });
    else this.nav.open({ url: a?.link_url || '/my-orders' });
  }

  get shopName(): string {
    return this.bootstrap.tenant.name;
  }

  get logoUrl(): string {
    return resolveImageUrl(this.bootstrap.tenant.logo_url);
  }

  get wishlistEnabled(): boolean {
    return this.bootstrap.features['wishlist'] === true;
  }

  get brandsEnabled(): boolean {
    return this.bootstrap.features['brands'] === true;
  }

  get topCategories(): StoreCategory[] {
    return this.categories.slice(0, 7);
  }

  ngOnInit(): void {
    // Scroll fires constantly: listen outside Angular and only re-enter when the shrink state flips
    this.zone.runOutsideAngular(() => window.addEventListener('scroll', this.onScroll, { passive: true }));
    this.scrolled = window.scrollY > SCROLL_ON;
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.onScroll);
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
  }

  private readonly onScroll = (): void => {
    const y = window.scrollY;
    // Once compact, stay compact until well above the shrink point (and vice versa).
    const scrolled = this.scrolled ? y > SCROLL_OFF : y > SCROLL_ON;
    if (scrolled !== this.scrolled) this.zone.run(() => (this.scrolled = scrolled));
  };

  /** Opens the dropdown under the hovered category (short delay so passing the pointer over doesn't flicker). */
  openCatMenu(category: StoreCategory, event: MouseEvent): void {
    this.cancelCatClose();
    clearTimeout(this.openTimer);
    const link = event.currentTarget as HTMLElement;
    const bar = link.closest('.fh-cats__inner') as HTMLElement | null;
    const delay = this.hoverCat ? 0 : 120;
    this.openTimer = setTimeout(() => {
      if (bar) {
        const left = link.getBoundingClientRect().left - bar.getBoundingClientRect().left;
        this.megaLeft = Math.max(0, Math.min(left, bar.clientWidth - MEGA_WIDTH));
      }
      this.hoverCat = category;
      this.allOpen = false;
      this.loadCatProducts(category);
    }, delay);
  }

  scheduleCatClose(): void {
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
    this.closeTimer = setTimeout(() => (this.hoverCat = null), 180);
  }

  cancelCatClose(): void {
    clearTimeout(this.closeTimer);
  }

  closeCatMenu(): void {
    clearTimeout(this.openTimer);
    clearTimeout(this.closeTimer);
    this.hoverCat = null;
  }

  productImage(p: StoreProduct): string {
    return resolveImageUrl(p.image_url);
  }

  openProduct(p: StoreProduct): void {
    this.closeCatMenu();
    this.go(['/catalog', 'product', p.public_id]);
  }

  private loadCatProducts(category: StoreCategory): void {
    if (this.catProducts[category.slug]) return;
    this.api
      .productPage(this.shop.slug, { category: category.slug, limit: 4, sort: 'newest' })
      .pipe(catchError(() => of(null)))
      .subscribe((page) => (this.catProducts = { ...this.catProducts, [category.slug]: page?.data ?? [] }));
  }

  @HostListener('document:click', ['$event'])
  closeMenus(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.fh-all')) this.allOpen = false;
  }

  isActive(category: StoreCategory): boolean {
    return this.router.url.split(/[?#]/)[0] === `/catalog/category/${category.slug}`;
  }

  search(): void {
    const term = this.searchTerm.trim();
    this.menuOpen = false;
    if (this.searchCategory && !term) {
      void this.router.navigate(['/catalog', 'category', this.searchCategory]);
      return;
    }
    if (!term) return;
    if (this.searchCategory) {
      // Search inside the chosen category: the category page filters by text as well
      void this.router.navigate(['/catalog', 'search'], { queryParams: { q: term, category: this.searchCategory } });
      return;
    }
    this.nav.search(term);
  }

  go(path: string[]): void {
    this.allOpen = false;
    this.menuOpen = false;
    this.hoverCat = null;
    void this.router.navigate(path);
  }

  /** "New in" is the newest products from the catalogue, not a separate CMS section. */
  newIn(): void {
    this.allOpen = false;
    this.menuOpen = false;
    this.hoverCat = null;
    void this.router.navigate(['/catalog'], { queryParams: { sort: 'newest' } });
  }

  openCategory(category: StoreCategory): void {
    this.go(['/catalog', 'category', category.slug]);
  }

  account(): void {
    this.go([this.auth.isLoggedIn ? '/account' : '/login']);
  }
}
