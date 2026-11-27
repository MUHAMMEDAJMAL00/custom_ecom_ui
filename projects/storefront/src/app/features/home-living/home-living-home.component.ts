import { Component, Input, OnDestroy, OnInit } from '@angular/core';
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
import { resolveImageUrl } from '../../core/utils/image.util';

const SLIDE_MS = 6000;
const PAGE_SIZE = 4;
/** Calm interior photos used only as design backdrops when an empty shop has no images. */
const DEFAULT_HERO_IMG = 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=1600&h=800&q=80&auto=format&fit=crop';
const DEFAULT_LOOK_IMG = 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&h=900&q=80&auto=format&fit=crop';
const DEFAULT_CONSULT_IMG = 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1000&h=800&q=80&auto=format&fit=crop';
/** Where the "Shop The Look" markers sit on the photo, in % of its width/height. */
const SPOTS = [{ x: 22, y: 66 }, { x: 46, y: 70 }, { x: 80, y: 62 }];

/**
 * Home & Living home page. Every block reads its copy, photo and picks from
 * Website → Home Sections (section keys below); the built-in text is only a fallback
 * for a section the shop has not edited, and a section switched off is hidden.
 */
@Component({
  standalone: false,
  selector: 'app-home-living-home',
  templateUrl: './home-living-home.component.html',
  styleUrls: ['./home-living-home.component.scss'],
})
export class HomeLivingHomeComponent implements OnInit, OnDestroy {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  slide = 0;
  paused = false;
  bestPage = 0;
  addedId: number | null = null;
  /** Repeated placeholder slots for an empty catalogue, so the layout keeps its shape. */
  readonly emptyTwo = [0, 1];
  readonly emptyThree = [0, 1, 2];
  readonly emptyFour = [0, 1, 2, 3];
  private timer?: ReturnType<typeof setInterval>;

  constructor(private nav: ShopNavService, private router: Router, private cart: CartService) {}

  ngOnInit(): void {
    this.timer = setInterval(() => {
      if (!this.paused && this.slides.length > 1) this.next();
    }, SLIDE_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'Shop'; }

  // ── Admin sections ──
  section(key: string): HomeSection | undefined { return this.sections?.[key]; }
  isOn(key: string): boolean { return !this.bootstrap?.hidden_sections?.includes(key); }
  /** Section text, or the built-in text when the shop left it empty. */
  t(key: string, field: 'eyebrow' | 'title' | 'subtitle' | 'highlight' | 'cta_label', fallback = ''): string {
    return (this.section(key)?.[field] as string | null) || fallback;
  }
  openSection(key: string, fallback = '/catalog'): void {
    const s = this.section(key);
    if (s?.category_id) this.nav.open({ categoryId: s.category_id });
    else this.nav.open({ url: s?.link_url || fallback });
  }

  // ── Hero slider: Home Banners; the hero section is the copy when there are none ──
  get slides(): StoreBanner[] {
    const banners = this.banners.filter((b) => !!b.image_url);
    if (banners.length) return banners;
    const hero = this.section('hero');
    if (hero?.image_url) return [this.heroAsBanner(hero)];
    // Empty shop: keep the hero full-bleed with a design backdrop instead of a flat block.
    if (this.isOn('hero')) {
      return [{
        id: 0, eyebrow: null, title: '', title_line2: null, text: null, cta_label: null,
        image_url: DEFAULT_HERO_IMG, category_id: null, category: null, link_url: null,
      }];
    }
    return [];
  }
  get current(): StoreBanner | undefined { return this.slides[this.slide]; }
  get heroEyebrow(): string { return this.current?.eyebrow || this.t('hero', 'eyebrow', `${this.tenantName} Home`); }
  get heroTitle(): string { return this.current?.title || this.t('hero', 'title', `Live Well. Live ${this.tenantName}.`); }
  get heroText(): string { return this.current?.text || this.t('hero', 'subtitle'); }
  get heroCta(): string { return this.current?.cta_label || this.t('hero', 'cta_label', 'Shop New Arrivals'); }
  get heroLink(): string {
    const hero = this.section('hero');
    return hero ? hero.highlight || '' : 'Explore all';
  }
  next(): void { this.slide = (this.slide + 1) % this.slides.length; }
  prev(): void { this.slide = (this.slide - 1 + this.slides.length) % this.slides.length; }
  setSlide(i: number): void { this.slide = i; }
  pad(n: number): string { return String(n).padStart(2, '0'); }

  // ── Product blocks: admin picks first, then automatic ──
  get newest(): StoreProduct[] {
    if (!this.isOn('new_arrivals')) return [];
    return this.withPicks('new_arrivals', this.products).slice(0, 3);
  }
  private get bestsellers(): StoreProduct[] {
    const shown = new Set(this.newest.map((p) => p.id));
    const picks = this.picks('most_loved');
    // Admin-picked Bestsellers always show, even when the same product is also in New Arrivals.
    const auto = this.products
      .filter((p) => !shown.has(p.id) && !picks.some((x) => x.id === p.id))
      .sort((a, b) => this.popularity(b) - this.popularity(a) || (this.discount(b) ?? 0) - (this.discount(a) ?? 0));
    return [...picks, ...auto].slice(0, PAGE_SIZE * 3);
  }
  private popularity(p: StoreProduct): number {
    const rating = Number(p.rating_avg) || 0;
    const count = Number(p.rating_count) || 0;
    return count ? rating * Math.log10(count + 1) : 0;
  }
  get bestPages(): number[] { return Array.from({ length: Math.ceil(this.bestsellers.length / PAGE_SIZE) }, (_, i) => i); }
  get bestShown(): StoreProduct[] {
    if (!this.isOn('most_loved')) return [];
    return this.bestsellers.slice(this.bestPage * PAGE_SIZE, (this.bestPage + 1) * PAGE_SIZE);
  }
  get gallery(): StoreProduct[] {
    if (!this.isOn('gallery')) return [];
    const picks = this.picks('gallery');
    return picks.length ? picks.slice(0, 5) : this.products.filter((p) => !!p.image_url).slice(0, 5);
  }
  /** Placeholder tiles needed to keep the journal grid three-up when the shop has fewer photos. */
  get galleryPlaceholders(): number[] {
    return Array.from({ length: Math.max(0, 3 - this.gallery.length) }, (_, i) => i);
  }

  // ── Shop The Look: section photo (else a banner), its product picks (else the first 3) ──
  get lookImg(): string {
    const own = this.section('looks')?.image_url;
    if (own) return this.img(own);
    const b = this.banners[2] || this.banners[1] || this.banners[0];
    return b?.image_url ? this.img(b.image_url) : DEFAULT_LOOK_IMG;
  }
  get spots(): { x: number; y: number; p: StoreProduct }[] {
    if (!this.isOn('looks')) return [];
    const picks = this.picks('looks');
    const list = picks.length ? picks : this.products;
    return SPOTS.slice(0, list.length).map((s, i) => ({ ...s, p: list[i] }));
  }

  // ── Categories: admin category cards (order, name, photo), else the first six ──
  get catTiles(): StoreCategory[] {
    if (!this.isOn('categories')) return [];
    const picked = this.categoryPicks('categories');
    return (picked.length ? picked : this.categoryTree).slice(0, 6);
  }

  private get decorCat(): StoreCategory | undefined {
    return this.categoryTree.find((c) => /d[ée]cor|accessor/i.test(c.name));
  }
  /** Two categories for the décor band: admin cards, else the décor category's children, else others with photos. */
  get bandItems(): StoreCategory[] {
    if (!this.isOn('decor_band')) return [];
    const picked = this.categoryPicks('decor_band');
    if (picked.length) return picked.slice(0, 2);
    const kids = (this.decorCat?.children ?? []).filter((c) => c.image_url);
    if (kids.length >= 2) return kids.slice(0, 2);
    return this.categoryTree.filter((c) => c.image_url && c !== this.decorCat).slice(-2);
  }
  /** Band title; a "|" in it breaks the line. The highlight is the second line. */
  get bandTitle(): string[] {
    const band = this.section('decor_band');
    const title = band ? band.title || '' : 'Artful Decor |';
    const line2 = band ? band.highlight || '' : 'Chic Accessories';
    return [...title.split('|').map((s) => s.trim()).filter(Boolean), ...(line2 ? [line2] : [])];
  }
  openBand(): void {
    const s = this.section('decor_band');
    if (s?.category_id || s?.link_url) this.openSection('decor_band');
    else if (this.decorCat) this.openCategory(this.decorCat);
    else this.go('/catalog');
  }

  // ── Styling help panel ──
  get consultImg(): string {
    if (!this.isOn('consult')) return '';
    const own = this.section('consult')?.image_url;
    if (own) return this.img(own);
    const b = this.banners[1] || this.banners[0];
    return b?.image_url ? this.img(b.image_url) : DEFAULT_CONSULT_IMG;
  }
  /** Each line of the text is one paragraph. */
  get consultText(): string[] {
    return this.t('consult', 'subtitle').split(/\n+/).map((s) => s.trim()).filter(Boolean);
  }
  get contactHref(): string {
    const s = this.section('consult');
    if (s?.link_url) return s.link_url;
    const t = this.bootstrap.tenant;
    return t.phone ? `tel:${t.phone}` : `mailto:${t.email}`;
  }
  /** Internal links (/catalog...) and category picks open in the app; tel:, mailto: and web links stay normal links. */
  get consultAppLink(): boolean {
    return !!this.section('consult')?.category_id || this.contactHref.startsWith('/');
  }

  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price);
    const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }

  go(url: string): void { void this.router.navigateByUrl(url); }
  openCategory(cat: StoreCategory): void { this.nav.open({ categoryId: cat.id }); }
  openProduct(p: StoreProduct): void { this.nav.product(p); }
  openBanner(b?: StoreBanner): void {
    if (b?.link_url) this.nav.open({ url: b.link_url });
    else if (b?.category_id) this.nav.open({ categoryId: b.category_id });
    else this.openSection('hero');
  }

  addToCart(p: StoreProduct, event: Event): void {
    event.stopPropagation();
    this.cart.add(p, null, 1, (ok: boolean) => {
      if (!ok) return;
      this.addedId = p.id;
      setTimeout(() => { if (this.addedId === p.id) this.addedId = null; }, 1600);
    });
  }

  // ── Helpers ──
  /** Products picked as cards on a section (with optional own name/photo), in card order. */
  private picks(key: string): StoreProduct[] {
    const out: StoreProduct[] = [];
    for (const item of this.section(key)?.items ?? []) {
      const product = item.product || this.products.find((p) => p.id === item.product_id);
      if (!product || out.some((p) => p.id === product.id)) continue;
      const override = item.title?.trim() || '';
      const name = /^Product #\d+$/.test(override) ? product.name : override || product.name;
      out.push({ ...product, name, image_url: item.image_url || product.image_url });
    }
    return out;
  }
  /** Picks first, then the automatic list without duplicates. */
  private withPicks(key: string, auto: StoreProduct[]): StoreProduct[] {
    const picks = this.picks(key);
    return [...picks, ...auto.filter((p) => !picks.some((x) => x.id === p.id))];
  }
  private categoryPicks(key: string): StoreCategory[] {
    const all = this.flatten(this.categoryTree);
    const out: StoreCategory[] = [];
    for (const item of (this.section(key)?.items ?? []) as HomeSectionItem[]) {
      const cat = all.find((c) => c.id === item.category_id);
      if (!cat || out.some((c) => c.id === cat.id)) continue;
      out.push({ ...cat, name: item.title?.trim() || cat.name, image_url: item.image_url || cat.image_url });
    }
    return out;
  }
  private flatten(list: StoreCategory[]): StoreCategory[] {
    return list.flatMap((c) => [c, ...this.flatten(c.children ?? [])]);
  }
  private heroAsBanner(s: HomeSection): StoreBanner {
    return {
      id: s.id, eyebrow: s.eyebrow, title: s.title || '', title_line2: null, text: s.subtitle,
      cta_label: s.cta_label, image_url: s.image_url, category_id: s.category_id, category: null, link_url: s.link_url,
    };
  }
}
