import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import {
  HomeSection,
  HomeSectionItem,
  HomeSections,
  StoreBanner,
  StoreCategory,
  StoreProduct,
  StorefrontBootstrap,
} from '../../core/models/storefront.model';
import { CartService } from '../../core/services/cart.service';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { StorefrontApiService } from '../../core/services/storefront-api.service';
import { resolveImageUrl } from '../../core/utils/image.util';

interface EditCard {
  eyebrow: string;
  title: string;
  text: string;
  image: string;
  cta: string;
  open: () => void;
}

interface BrandLink {
  name: string;
  open: () => void;
}

/** Editorial backdrop for an empty shop with no banners. */
const DEFAULT_HERO_IMG = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1400&h=1000&q=80&auto=format&fit=crop';

@Component({
  standalone: false,
  selector: 'app-minimal-home',
  templateUrl: './minimal-home.component.html',
  styleUrls: ['./minimal-home.component.scss'],
})
export class MinimalHomeComponent implements OnInit {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  readonly fallbackServices = [
    { icon: 'bi-truck', title: 'Free shipping', text: 'On orders over ₹999' },
    { icon: 'bi-arrow-counterclockwise', title: 'Easy returns', text: 'Within 7 days of delivery' },
    { icon: 'bi-shield-lock', title: 'Secure checkout', text: 'Encrypted payments' },
    { icon: 'bi-chat-dots', title: 'Here to help', text: 'Mon–Sat, 10am – 7pm' },
  ];

  slide = 0;
  paused = false;
  addedId: number | null = null;

  newsletterEmail = '';
  newsletterState: 'idle' | 'sending' | 'done' | 'error' = 'idle';
  newsletterMessage = '';

  /** One stable shuffle per browser session, so the home changes between visits but not on every scroll. */
  private readonly sessionSeed = this.readSessionSeed();

  constructor(
    private nav: ShopNavService,
    private router: Router,
    private cart: CartService,
    private api: StorefrontApiService,
  ) {}

  ngOnInit(): void {
    this.slide = this.slides.length ? this.sessionSeed % this.slides.length : 0;
  }

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'Shop'; }

  // ── Admin-managed sections ──
  get heroSection(): HomeSection | undefined { return this.section('hero'); }
  get featuredSection(): HomeSection | undefined { return this.section('featured'); }
  get categoriesSection(): HomeSection | undefined { return this.section('categories'); }
  get newArrivalsSection(): HomeSection | undefined { return this.section('new_arrivals'); }
  get dealsSection(): HomeSection | undefined { return this.section('deals'); }
  get mostLovedSection(): HomeSection | undefined { return this.section('most_loved'); }
  get brandsSection(): HomeSection | undefined { return this.section('brands'); }
  get perksSection(): HomeSection | undefined { return this.section('perks'); }
  get newsletterSection(): HomeSection | undefined { return this.section('newsletter'); }
  get showNewsletter(): boolean { return this.bootstrap?.features?.['newsletter'] !== false && this.isOn('newsletter'); }

  section(key: string): HomeSection | undefined { return this.sections?.[key]; }
  /** False when the section is switched off in admin: then it is hidden, not replaced by fallback content. */
  isOn(key: string): boolean { return !this.bootstrap?.hidden_sections?.includes(key); }
  sectionEyebrow(key: string, fallback: string): string { return this.section(key)?.eyebrow || fallback; }
  sectionTitle(key: string, fallback: string): string { return this.section(key)?.title || fallback; }
  sectionSubtitle(key: string, fallback: string): string { return this.section(key)?.subtitle || fallback; }
  sectionCta(key: string, fallback: string): string { return this.section(key)?.cta_label || fallback; }

  // ── Hero (the active progress bar's animation advances the slides; hover pauses it) ──
  get slides(): StoreBanner[] {
    const banners = this.banners.filter((b) => !!b.image_url);
    if (banners.length) return banners;
    const hero = this.heroSection;
    if (hero?.image_url) return [this.heroAsBanner(hero)];
    if (this.isOn('hero')) {
      return [{
        id: 0, eyebrow: null, title: '', title_line2: null, text: null, cta_label: null,
        image_url: DEFAULT_HERO_IMG, category_id: null, category: null, link_url: null,
      }];
    }
    return [];
  }
  get current(): StoreBanner | undefined { return this.slides[this.slide]; }
  get nextSlide(): StoreBanner | undefined {
    return this.slides.length > 1 ? this.slides[(this.slide + 1) % this.slides.length] : undefined;
  }

  heroEyebrow(b?: StoreBanner): string { return b?.eyebrow || this.heroSection?.eyebrow || 'New Season'; }
  heroTitle(b?: StoreBanner): string { return b?.title || this.heroSection?.title || 'Less, But Better'; }
  heroTitleLine2(b?: StoreBanner): string { return b?.title_line2 || this.heroSection?.highlight || ''; }
  heroText(b?: StoreBanner): string {
    return b?.text || this.heroSection?.subtitle || 'Timeless pieces built to last — for the considered wardrobe and home.';
  }
  heroCta(b?: StoreBanner): string { return b?.cta_label || this.heroSection?.cta_label || 'Shop the collection'; }

  /** A product from the slide's category (children included), else one of the newest. */
  get heroProduct(): StoreProduct | undefined {
    const ids = this.categoryIds(this.current?.category_id);
    const inCat = ids.length
      ? this.products.find((p) => ids.includes(Number(p.category_id)) || (p.Category?.id ? ids.includes(p.Category.id) : false))
      : undefined;
    return inCat || this.products[this.slide % Math.max(this.products.length, 1)];
  }

  /**
   * Admin-picked product cards win. With none, the card follows the shop's newest
   * products and the current hero slide.
   */
  get featuredProducts(): StoreProduct[] { return this.productsForItems(this.featuredSection); }
  get featuredProduct(): StoreProduct | undefined {
    if (!this.isOn('featured')) return undefined;
    const products = this.featuredProducts;
    return products.length ? products[this.slide % products.length] : this.heroProduct;
  }
  get featuredLabel(): string { return this.featuredSection?.eyebrow || this.featuredSection?.title || 'Featured'; }

  next(): void { if (this.slides.length) this.slide = (this.slide + 1) % this.slides.length; }
  prev(): void { if (this.slides.length) this.slide = (this.slide - 1 + this.slides.length) % this.slides.length; }
  pad(n: number): string { return String(n).padStart(2, '0'); }

  // ── Content ──
  /**
   * Category cards: the categories picked in admin (cards linked to a category, in their
   * order, with an optional own name and photo), else the first five departments.
   */
  get cats(): StoreCategory[] {
    if (!this.isOn('categories')) return [];
    const all = this.flattenCategories(this.categoryTree);
    const picked: StoreCategory[] = [];
    for (const item of this.categoriesSection?.items ?? []) {
      const cat = all.find((c) => c.id === item.category_id);
      if (!cat || picked.some((c) => c.id === cat.id)) continue;
      picked.push({ ...cat, name: item.title?.trim() || cat.name, image_url: item.image_url || cat.image_url });
    }
    return (picked.length ? picked : this.categoryTree).slice(0, 5);
  }

  /** Admin-pinned products first, then the newest ones, 8 in all. */
  get newArrivals(): StoreProduct[] {
    if (!this.isOn('new_arrivals')) return [];
    const pinned = this.productsForItems(this.newArrivalsSection);
    const rest = this.products.filter((p) => !pinned.some((x) => x.id === p.id));
    return [...pinned, ...rest].slice(0, 8);
  }

  /** Admin picks first; otherwise the best rated, then biggest discounts, rotated per session. */
  get mostLoved(): StoreProduct[] {
    if (!this.isOn('most_loved')) return [];
    const curated = this.productsForItems(this.mostLovedSection);
    if (curated.length) return curated.slice(0, 8);

    const shown = new Set(this.newArrivals.map((p) => p.id));
    const pool = this.products.filter((p) => !shown.has(p.id));
    const ranked = [...pool].sort((a, b) => {
      const byRating = this.popularity(b) - this.popularity(a);
      return byRating !== 0 ? byRating : (this.discount(b) ?? 0) - (this.discount(a) ?? 0);
    });
    return this.rotate(ranked.slice(0, Math.min(8, ranked.length))).slice(0, 4);
  }

  /** Two-up editorial: admin cards first, otherwise the second and third hero banners. */
  get edits(): EditCard[] {
    if (!this.isOn('deals')) return [];
    const items = this.dealsSection?.items ?? [];
    if (items.length) {
      return items.slice(0, 2).map((i) => ({
        eyebrow: i.eyebrow || '',
        title: i.title,
        text: i.subtitle || '',
        image: this.img(i.image_url),
        cta: this.sectionCta('deals', 'Discover'),
        open: () => this.openItem(i),
      }));
    }
    return this.banners.slice(1, 3).filter((b) => !!b.image_url).map((b) => ({
      eyebrow: b.eyebrow || '',
      title: b.title,
      text: b.text || '',
      image: this.img(b.image_url),
      cta: b.cta_label || this.sectionCta('deals', 'Discover'),
      open: () => this.openBanner(b),
    }));
  }

  get brandLinks(): BrandLink[] {
    if (!this.isOn('brands')) return [];
    const items = this.brandsSection?.items ?? [];
    if (items.length) {
      return items.slice(0, 12).map((i) => ({ name: i.title, open: () => this.openItem(i) }));
    }
    return this.brands.map((name) => ({ name, open: () => this.searchBrand(name) }));
  }

  get brands(): string[] {
    return [...new Set(this.products.map((p) => p.Brand?.name || p.brand).filter((n): n is string => !!n))].slice(0, 8);
  }

  /** Perks strip: the shop's cards when set, else the starter copy. */
  get services(): { icon: string; title: string; text: string }[] {
    if (!this.isOn('perks')) return [];
    const items = this.perksSection?.items ?? [];
    if (!items.length) return this.fallbackServices;
    return items.map((i) => ({ icon: i.icon || 'bi-patch-check', title: i.title, text: i.subtitle || '' }));
  }

  img(url: string | null | undefined): string { return url ? resolveImageUrl(url) : ''; }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price);
    const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }

  // ── Navigation ──
  go(url: string): void { void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.nav.open({ categoryId: cat.id }); }
  openProduct(p: StoreProduct): void { this.nav.product(p); }

  openBanner(b?: StoreBanner): void {
    if (b?.link_url) this.nav.open({ url: b.link_url });
    else if (b?.category_id) this.nav.open({ categoryId: b.category_id });
    else if (this.heroSection) this.openSection('hero', '/catalog');
    else this.go('/catalog');
  }

  openSection(key: string, fallback = '/catalog'): void {
    const s = this.section(key);
    if (s?.category_id) this.nav.open({ categoryId: s.category_id });
    else this.nav.open({ url: s?.link_url || fallback });
  }

  openItem(i: HomeSectionItem): void {
    const product = this.productForItem(i);
    if (product) { this.nav.product(product); return; }
    if (i.category_id) this.nav.open({ categoryId: i.category_id });
    else this.nav.open({ url: i.link_url || '/catalog' });
  }

  searchBrand(name: string): void { this.nav.search(name); }

  addToCart(p: StoreProduct, event: Event): void {
    event.stopPropagation();
    this.cart.add(p, null, 1, (ok: boolean) => {
      if (!ok) return;
      this.addedId = p.id;
      setTimeout(() => { if (this.addedId === p.id) this.addedId = null; }, 1600);
    });
  }

  subscribe(event: Event): void {
    event.preventDefault();
    const email = this.newsletterEmail.trim();
    if (!email || this.newsletterState === 'sending') return;

    this.newsletterState = 'sending';
    this.newsletterMessage = '';
    this.api.newsletter(this.bootstrap?.tenant?.slug || '', email).subscribe({
      next: (res) => {
        this.newsletterState = 'done';
        this.newsletterMessage = res?.message || 'Thanks for subscribing.';
        this.newsletterEmail = '';
      },
      error: (err) => {
        this.newsletterState = 'error';
        this.newsletterMessage = err.error?.message || 'Could not subscribe. Please try again.';
      },
    });
  }

  // ── Helpers ──
  private productsForItems(section?: HomeSection): StoreProduct[] {
    const out: StoreProduct[] = [];
    for (const item of section?.items ?? []) {
      const product = this.productForItem(item);
      if (!product || out.some((p) => p.id === product.id)) continue;
      // The admin can override the card name and photo without changing the product.
      // Ignore the old "Product #id" placeholder so a real product name always wins.
      const override = item.title?.trim() || '';
      const name = /^Product #\d+$/.test(override) ? product.name : override || product.name;
      out.push({
        ...product,
        name,
        image_url: item.image_url || product.image_url,
      });
    }
    return out;
  }

  private productForItem(item: HomeSectionItem): StoreProduct | undefined {
    return item.product || this.products.find((p) => p.id === item.product_id) || undefined;
  }

  private popularity(p: StoreProduct): number {
    const rating = Number(p.rating_avg) || 0;
    const count = Number(p.rating_count) || 0;
    return count ? rating * Math.log10(count + 1) : 0;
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

  private rotate<T>(list: T[]): T[] {
    if (list.length < 2) return list;
    const offset = this.sessionSeed % list.length;
    return [...list.slice(offset), ...list.slice(0, offset)];
  }

  private heroAsBanner(s: HomeSection): StoreBanner {
    return {
      id: s.id,
      eyebrow: s.eyebrow,
      title: s.title || 'Less, But Better',
      title_line2: s.highlight || null,
      text: s.subtitle,
      cta_label: s.cta_label,
      image_url: s.image_url,
      category_id: s.category_id,
      category: null,
      link_url: s.link_url,
    };
  }

  private readSessionSeed(): number {
    try {
      const key = 'sf.home.seed';
      let seed = sessionStorage.getItem(key);
      if (!seed) {
        seed = Math.random().toString(36).slice(2);
        sessionStorage.setItem(key, seed);
      }
      return [...seed].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
    } catch {
      return 0;
    }
  }
}
