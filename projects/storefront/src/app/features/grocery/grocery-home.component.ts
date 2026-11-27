import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { StorefrontApiService } from '../../core/services/storefront-api.service';
import { Router } from '@angular/router';
import {
  HomeSectionItem,
  HomeSections,
  StoreBanner,
  StoreCategory,
  StoreProduct,
  StorefrontBootstrap,
} from '../../core/models/storefront.model';
import { CartService } from '../../core/services/cart.service';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { resolveImageUrl } from '../../core/utils/image.util';

interface HeroSlide {
  image: string;
  title: string;
}

const DEFAULT_HERO_IMAGES = [
  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&h=900&q=80&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1543168256-418811576931?w=1200&h=900&q=80&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1200&h=900&q=80&auto=format&fit=crop',
];

@Component({
  standalone: false,
  selector: 'app-grocery-home',
  templateUrl: './grocery-home.component.html',
  styleUrls: ['./grocery-home.component.scss'],
})
export class GroceryHomeComponent implements OnInit, OnDestroy {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  searchTerm = '';
  addedId: number | null = null;
  heroIndex = 0;
  heroPaused = false;
  private heroTimer?: ReturnType<typeof setInterval>;

  readonly fallbackPerks = [
    { icon: 'bi-clock', title: '2-hour delivery', text: 'Fresh to your doorstep' },
    { icon: 'bi-leaf', title: '100% fresh', text: 'Farm-sourced daily' },
    { icon: 'bi-arrow-repeat', title: 'Easy returns', text: 'Not fresh? We refund' },
    { icon: 'bi-headset', title: '24/7 support', text: 'Always here to help' },
  ];

  constructor(
    private nav: ShopNavService,
    private router: Router,
    readonly cart: CartService,
    readonly wishlist: WishlistService,
    private api: StorefrontApiService,
  ) {}

  // ── Admin sections (Website → Home Sections); built-in text only when a field is empty ──
  isOn(key: string): boolean { return !this.bootstrap?.hidden_sections?.includes(key); }
  t(key: string, field: 'eyebrow' | 'title' | 'subtitle' | 'highlight' | 'cta_label', fallback = ''): string {
    const s = this.sections?.[key];
    return s ? (s[field] as string | null) ?? '' : fallback;
  }
  openSection(key: string, fallback = '/catalog'): void {
    const s = this.sections?.[key];
    if (s?.category_id) this.nav.open({ categoryId: s.category_id });
    else this.nav.open({ url: s?.link_url || fallback });
  }
  /** Site-wide copy from the bootstrap (every page): announcement bar, footer, newsletter. */
  site(key: 'announcement' | 'footer' | 'newsletter', field: 'eyebrow' | 'title' | 'subtitle' | 'highlight' | 'cta_label', fallback: string): string {
    const s = this.bootstrap?.site?.[key];
    return s ? s[field] ?? '' : fallback;
  }
  get announceOn(): boolean { return this.isOn('announcement'); }
  get pickLabel(): string { return this.t('featured', 'eyebrow', "Today's pick") || this.t('featured', 'title', "Today's pick"); }
  openAnnounceLink(): void {
    const a = this.bootstrap?.site?.announcement;
    if (a?.category_id) this.nav.open({ categoryId: a.category_id });
    else this.nav.open({ url: a?.link_url || '/my-orders' });
  }
  get socials(): { icon: string; label: string; url: string }[] {
    return (this.bootstrap?.site?.footer?.items ?? []).filter((i) => !!i.link_url)
      .map((i) => ({ icon: i.icon || 'bi-link-45deg', label: i.title, url: i.link_url! }));
  }
  get newsOn(): boolean { return this.bootstrap?.features?.['newsletter'] !== false && this.isOn('newsletter'); }

  newsEmail = '';
  newsState: 'idle' | 'sending' | 'done' | 'error' = 'idle';
  newsMessage = '';
  subscribe(event: Event): void {
    event.preventDefault();
    const email = this.newsEmail.trim();
    if (!email || this.newsState === 'sending') return;
    this.newsState = 'sending';
    this.api.newsletter(this.bootstrap?.tenant?.slug || '', email).subscribe({
      next: (res) => { this.newsState = 'done'; this.newsMessage = res?.message || 'Thanks for subscribing.'; this.newsEmail = ''; },
      error: (err) => { this.newsState = 'error'; this.newsMessage = err.error?.message || 'Could not subscribe. Please try again.'; },
    });
  }

  ngOnInit(): void {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.heroTimer = setInterval(() => {
      if (!this.heroPaused) this.nextHero();
    }, 4500);
  }

  ngOnDestroy(): void {
    clearInterval(this.heroTimer);
  }

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'FreshBasket'; }
  get currentYear(): number { return new Date().getFullYear(); }
  get wishlistEnabled(): boolean { return this.bootstrap?.features?.['wishlist'] === true; }

  get heroImg(): string {
    const banner = this.heroBanner;
    return banner?.image_url ? resolveImageUrl(banner.image_url) : this.img(this.products[0]?.image_url);
  }
  get heroBanner(): StoreBanner | undefined { return this.banners[0]; }
  get heroBanners(): StoreBanner[] {
    const banners = this.banners.filter((banner) => !!banner.image_url);
    if (banners.length) return banners;
    const hero = this.sections?.['hero'];
    if (hero?.image_url) {
      return [{ id: hero.id, eyebrow: hero.eyebrow, title: hero.title || '', title_line2: null, text: hero.subtitle, cta_label: hero.cta_label,
        image_url: hero.image_url, category_id: hero.category_id, category: null, link_url: hero.link_url }];
    }
    // Empty shop: keep the produce gallery and copy, just with design backdrops.
    if (!this.isOn('hero')) return [];
    return DEFAULT_HERO_IMAGES.map((image, i) => ({
      id: -1 - i, eyebrow: null, title: '', title_line2: null, text: null, cta_label: null,
      image_url: image, category_id: null, category: null, link_url: null,
    }));
  }
  get heroEyebrow(): string { return this.heroBanner?.eyebrow || this.t('hero', 'eyebrow', 'Farm to doorstep'); }
  get heroTitle(): string { return this.heroBanner?.title || this.t('hero', 'title', 'Fresh groceries, delivered with care.'); }
  get heroText(): string { return this.heroBanner?.text || this.t('hero', 'subtitle', 'Fruits and vegetables sourced from local farms, delivered to your home in two hours.'); }
  get heroCta(): string { return this.heroBanner?.cta_label || this.t('hero', 'cta_label', 'Shop fresh'); }
  openHero(): void {
    const b = this.heroBanner;
    if (b?.link_url) this.nav.open({ url: b.link_url });
    else if (b?.category_id) this.nav.open({ categoryId: b.category_id });
    else this.openSection('hero');
  }
  get currentHeroBanner(): StoreBanner | undefined {
    const banners = this.heroBanners;
    return banners.length ? banners[this.heroIndex % banners.length] : undefined;
  }

  get heroSlides(): HeroSlide[] {
    const seen = new Set<string>();
    const slides: HeroSlide[] = [];
    for (const banner of this.heroBanners) {
      const image = resolveImageUrl(banner.image_url);
      if (seen.has(image)) continue;
      seen.add(image);
      slides.push({ image, title: banner.title });
    }
    return slides;
  }

  heroSlideClass(index: number): string {
    const total = this.heroSlides.length;
    if (!total) return 'is-hidden';
    const offset = ((index - this.heroIndex) % total + total) % total;
    if (offset === 0) return 'is-center';
    if (offset === 1) return 'is-right';
    if (offset === total - 1) return 'is-left';
    if (offset === 2) return 'is-far-right';
    if (offset === total - 2) return 'is-far-left';
    return 'is-hidden';
  }

  nextHero(): void {
    const total = this.heroSlides.length;
    if (total > 1) this.heroIndex = (this.heroIndex + 1) % total;
  }
  prevHero(): void {
    const total = this.heroSlides.length;
    if (total > 1) this.heroIndex = (this.heroIndex - 1 + total) % total;
  }
  setHero(index: number): void { this.heroIndex = index; }
  pad(n: number): string { return String(n).padStart(2, '0'); }

  /** Departments: admin category cards (order, name, photo), else the first six. */
  get cats(): StoreCategory[] {
    const all = this.flattenCategories(this.categoryTree);
    const picked: StoreCategory[] = [];
    for (const item of this.sections?.['categories']?.items ?? []) {
      const cat = all.find((c) => c.id === item.category_id);
      if (cat && !picked.some((c) => c.id === cat.id)) picked.push({ ...cat, name: item.title?.trim() || cat.name, image_url: item.image_url || cat.image_url });
    }
    return (picked.length ? picked : this.categoryTree).slice(0, 6);
  }
  get catsOn(): boolean { return this.isOn('categories'); }

  /** Product tab: everything, only discounted items, or one department. */
  prodFilter: 'all' | 'offers' | number = 'all';

  get prods(): StoreProduct[] {
    const f = this.prodFilter;
    if (!this.isOn('new_arrivals')) return [];
    const pins = this.productsForSection('new_arrivals');
    let list = [...pins, ...this.products.filter((p) => !pins.some((x) => x.id === p.id))];
    if (f === 'offers') list = list.filter((p) => !!this.discount(p));
    else if (typeof f === 'number') {
      const ids = this.categoryIds(f);
      list = list.filter((p) => ids.includes(Number(p.category_id ?? p.Category?.id)));
    }
    return list.slice(0, 8);
  }

  /** Tabs only for departments that have products in the list (no empty tabs). */
  get prodTabs(): StoreCategory[] {
    return this.cats.filter((c) => {
      const ids = this.categoryIds(c.id);
      return this.products.some((p) => ids.includes(Number(p.category_id ?? p.Category?.id)));
    }).slice(0, 4);
  }
  get hasOffers(): boolean { return this.products.some((p) => !!this.discount(p)); }
  setFilter(f: 'all' | 'offers' | number): void { this.prodFilter = f; }

  saving(p: StoreProduct): number {
    const s = Number(p.mrp) - Number(p.selling_price);
    return s > 0 ? Math.round(s) : 0;
  }
  rating(p: StoreProduct): number { return Number(p.rating_avg) || 0; }
  inStock(p: StoreProduct): boolean {
    const inv = p.ProductInventories;
    return !inv?.length || inv.some((r) => Number(r.quantity) > 0);
  }
  isWished(p: StoreProduct): boolean { return this.wishlist.has(p.id); }
  toggleWish(p: StoreProduct, event: Event): void {
    event.stopPropagation();
    this.wishlist.toggle(p);
  }

  /**
   * Admin-picked products from Website → Home Sections → Today's pick win.
   * Otherwise the card follows the current hero department, then falls back to
   * the newest product with a photo.
   */
  get heroPick(): StoreProduct | undefined {
    if (!this.isOn('featured')) return undefined;
    const featured = this.productsForSection('featured');
    if (featured.length) return featured[this.heroIndex % featured.length];

    const withImages = this.products.filter((p) => !!p.image_url);
    const ids = this.categoryIds(this.currentHeroBanner?.category_id);
    const inCategory = ids.length
      ? withImages.filter((p) => ids.includes(Number(p.category_id)) || (p.Category?.id ? ids.includes(p.Category.id) : false))
      : [];
    const pool = inCategory.length ? inCategory : withImages;
    return pool.length ? pool[this.heroIndex % pool.length] : this.products[0];
  }

  private productsForSection(key: string): StoreProduct[] {
    const items = this.sections?.[key]?.items ?? [];
    const out: StoreProduct[] = [];
    for (const item of items) {
      const product = item.product || this.products.find((p) => p.id === item.product_id);
      if (product && !out.some((p) => p.id === product.id)) out.push(product);
    }
    return out;
  }

  private categoryIds(categoryId?: number | null): number[] {
    if (!categoryId) return [];
    const all = this.flattenCategories(this.categoryTree);
    const root = all.find((c) => c.id === categoryId);
    if (!root) return [categoryId];
    const ids = [root.id];
    const stack = [...(root.children ?? [])];
    while (stack.length) {
      const child = stack.pop()!;
      ids.push(child.id);
      stack.push(...(child.children ?? []));
    }
    return ids;
  }

  private flattenCategories(list: StoreCategory[]): StoreCategory[] {
    return list.flatMap((c) => [c, ...this.flattenCategories(c.children ?? [])]);
  }

  get perks(): { icon: string; title: string; text: string }[] {
    if (!this.isOn('perks')) return [];
    const items = this.sections?.['perks']?.items ?? [];
    if (!items.length) return this.fallbackPerks;
    return items.map((i) => ({ icon: i.icon || 'bi-patch-check', title: i.title, text: i.subtitle || '' }));
  }

  get departments(): HomeSectionItem[] {
    if (!this.isOn('deals')) return [];
    return (this.sections?.['deals']?.items ?? []).filter((i) => !!i.image_url).slice(0, 2);
  }

  img(url: string | null | undefined): string { return url ? resolveImageUrl(url) : ''; }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price);
    const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }

  iconFor(name: string): string {
    const value = name.toLowerCase();
    if (/bread|bakery|cake/.test(value)) return 'bi-basket2';
    if (/fruit|citrus|berr/.test(value)) return 'bi-apple';
    if (/juice|drink|beverage/.test(value)) return 'bi-cup-straw';
    if (/leaf|green|veg/.test(value)) return 'bi-flower1';
    if (/milk|cream|cheese|dairy|egg/.test(value)) return 'bi-egg-fried';
    if (/snack|frozen|pantry|rice|oil/.test(value)) return 'bi-basket3';
    return 'bi-basket2';
  }

  home(): void { this.nav.home(); }
  go(url: string): void { void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.nav.open({ categoryId: cat.id }); }
  openProduct(p: StoreProduct): void { this.nav.product(p); }

  openDepartment(item: HomeSectionItem): void {
    if (item.category_id) this.nav.open({ categoryId: item.category_id });
    else this.nav.open({ url: item.link_url || '/catalog' });
  }

  search(event: Event): void {
    event.preventDefault();
    if (this.searchTerm.trim()) this.nav.search(this.searchTerm);
  }

  addToCart(p: StoreProduct, event: Event): void {
    event.stopPropagation();
    this.cart.add(p, null, 1, (ok: boolean) => {
      if (!ok) return;
      this.addedId = p.id;
      setTimeout(() => { if (this.addedId === p.id) this.addedId = null; }, 1600);
    });
  }

  backToTop(): void { window.scrollTo({ top: 0, behavior: 'smooth' }); }
}
