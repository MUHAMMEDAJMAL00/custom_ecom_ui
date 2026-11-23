import { Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import {
  HomeSections,
  StoreBanner,
  StoreBrand,
  StoreCategory,
  StoreProduct,
  StorefrontBootstrap,
} from '../../core/models/storefront.model';
import { ShopContextService } from '../../core/services/shop-context.service';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { StorefrontApiService } from '../../core/services/storefront-api.service';
import { resolveImageUrl } from '../../core/utils/image.util';
import { HomeLink } from '../classic/classic-content';
import {
  FASHION_PROMO,
  FASHION_SERVICES,
  FASHION_SLIDES,
  FASHION_TILES,
  FashionService,
  FashionSlide,
  FashionTile,
  categoryImageFor,
} from './fashion-content';

interface CategoryRow {
  category: StoreCategory;
  products: StoreProduct[];
}

interface ValueCard {
  title: string;
  subtitle: string;
  image: string;
  link: HomeLink;
}

interface BrandCard {
  title: string;
  eyebrow: string;
  subtitle: string;
  image: string;
  link: HomeLink;
}

interface LabelCard {
  name: string;
  initials: string;
  image: string | null;
  eyebrow: string;
  subtitle: string;
  count: string;
  top: boolean;
  open: () => void;
}

const HERO_INTERVAL_MS = 6000;
const DEFAULT_PROMO_LINK: HomeLink = { keywords: ['dress'] };

/**
 * Fashion template home: hero slider + new-arrival tiles, service strip, category grid,
 * style of the week, promo band, a product row per top category and a shop-by-label strip.
 * Copy and cards come from the shop's banners and Home Sections (deals = new-arrival tiles,
 * perks = services, value = style of the week heading, hot_offers = promo band, brands = labels).
 */
@Component({
  selector: 'app-fashion-home',
  standalone: false,
  templateUrl: './fashion-home.component.html',
  styleUrls: ['./fashion-home.component.scss'],
})
export class FashionHomeComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  slides: FashionSlide[] = FASHION_SLIDES;
  tiles: FashionTile[] = FASHION_TILES;
  services: FashionService[] = FASHION_SERVICES;
  promo = { ...FASHION_PROMO, link: DEFAULT_PROMO_LINK };
  dealsTitle = 'Style of the Week';
  dealsSubtitle = 'Hand-picked looks, updated weekly';
  categoriesTitle = 'Shop by Category';
  categoriesCta = 'All products';
  valueCards: ValueCard[] = [];
  brandsTitle = 'Shop by Label';
  brandsCta = 'All labels';
  rowsTitle = 'Shop the edit';
  rowsCta = 'View all';
  brands: StoreBrand[] = [];
  brandCards: BrandCard[] = [];
  rows: CategoryRow[] = [];
  activeRow = 0;
  slideIndex = 0;
  currency = 'INR';

  @ViewChild('dealRow') private dealRow?: ElementRef<HTMLElement>;

  private timer?: ReturnType<typeof setInterval>;

  constructor(
    readonly nav: ShopNavService,
    private api: StorefrontApiService,
    private shop: ShopContextService,
  ) {}

  ngOnChanges(): void {
    this.currency = this.bootstrap.tenant.currency || 'INR';
    if (this.banners.length) {
      this.slides = this.banners.map((b, i) => ({
        eyebrow: b.eyebrow || '',
        title: [b.title, b.title_line2].filter(Boolean).join(' '),
        text: b.text || '',
        cta: b.cta_label || 'Shop now',
        image: b.image_url ? resolveImageUrl(b.image_url) : FASHION_SLIDES[i % FASHION_SLIDES.length].image,
        categoryId: b.category_id ?? undefined,
        url: b.link_url ?? undefined,
      }));
    } else {
      const hero = this.sections['hero'];
      this.slides = hero?.image_url
        ? [{
            eyebrow: hero.eyebrow || '', title: hero.title || '', text: hero.subtitle || '', cta: hero.cta_label || 'Shop now',
            image: resolveImageUrl(hero.image_url), categoryId: hero.category_id ?? undefined, url: hero.link_url ?? undefined,
          }]
        : FASHION_SLIDES;
    }
    if (this.slideIndex >= this.slides.length) this.slideIndex = 0;
    this.applySections();
    this.loadRows();
    this.loadBrands();
    this.startTimer();
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  /** False when the section is switched off in Website → Home Sections: then it is hidden. */
  isOn(key: string): boolean { return !this.bootstrap?.hidden_sections?.includes(key); }

  /** Category strip: admin category cards (order, name, photo), else every top category. */
  get stripCategories(): StoreCategory[] {
    if (!this.isOn('categories')) return [];
    const picked = this.pickedCategories('categories');
    return picked.length ? picked : this.categoryTree;
  }

  private pickedCategories(key: string): StoreCategory[] {
    const all = this.flatten(this.categoryTree);
    const out: StoreCategory[] = [];
    for (const item of this.sections[key]?.items ?? []) {
      const cat = all.find((c) => c.id === item.category_id);
      if (!cat || out.some((c) => c.id === cat.id)) continue;
      out.push({ ...cat, name: item.title?.trim() || cat.name, image_url: item.image_url || cat.image_url });
    }
    return out;
  }

  private flatten(list: StoreCategory[]): StoreCategory[] {
    return list.flatMap((c) => [c, ...this.flatten(c.children ?? [])]);
  }

  /** Products with the biggest discount first, for "Style of the week". */
  get showPromo(): boolean { return this.isOn('hot_offers'); }
  get showValue(): boolean { return this.isOn('value'); }

  get deals(): StoreProduct[] {
    const off = (p: StoreProduct) => {
      const mrp = Number(p.mrp) || 0;
      const price = Number(p.selling_price) || 0;
      return mrp > price ? (mrp - price) / mrp : 0;
    };
    return [...this.products].sort((a, b) => off(b) - off(a)).slice(0, 10);
  }

  get brandsEnabled(): boolean {
    return this.bootstrap.features['brands'] === true;
  }

  /** One card model for both CMS-picked labels and the catalogue's brands. */
  get labelCards(): LabelCard[] {
    if (!this.isOn('brands')) return [];
    if (this.brandCards.length) {
      return this.brandCards.map((b) => ({
        name: b.title,
        initials: b.title.charAt(0).toUpperCase(),
        image: b.image || null,
        eyebrow: b.eyebrow,
        subtitle: b.subtitle,
        count: '',
        top: false,
        open: () => this.open(b.link),
      }));
    }
    return this.brands.map((b) => ({
      name: b.name,
      initials: this.brandInitials(b),
      image: b.logo_url ? this.brandLogo(b) : null,
      eyebrow: '',
      subtitle: 'Shop now',
      count: b.product_count ? `${b.product_count} items` : '',
      top: this.isTopBrand(b),
      open: () => this.nav.open({ url: '/catalog/brand/' + b.slug }),
    }));
  }

  categoryImage(c: StoreCategory): string {
    return c.image_url ? resolveImageUrl(c.image_url) : categoryImageFor(c.name);
  }

  brandLogo(b: StoreBrand): string {
    return resolveImageUrl(b.logo_url);
  }

  /** Stable hue per brand (hashed from its name) so each tile gets its own accent colour. */
  brandHue(b: StoreBrand): number {
    let h = 0;
    for (const ch of b.name) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return h;
  }

  brandInitials(b: StoreBrand): string {
    return b.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  /** The three labels with the most products get a "Top" highlight. */
  isTopBrand(b: StoreBrand): boolean {
    return b.product_count > 0 && this.topBrandIds.has(b.id);
  }

  private topBrandIds = new Set<number>();

  goToSlide(i: number): void {
    this.slideIndex = i;
    this.startTimer();
  }

  step(delta: number): void {
    this.goToSlide((this.slideIndex + delta + this.slides.length) % this.slides.length);
  }

  open(link: HomeLink): void {
    this.nav.open(link);
  }

  scrollRow(el: HTMLElement, dir: number): void {
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  }

  scrollDeals(dir: number): void {
    const el = this.dealRow?.nativeElement;
    if (el) this.scrollRow(el, dir);
  }

  private startTimer(): void {
    clearInterval(this.timer);
    if (this.slides.length < 2) return;
    this.timer = setInterval(() => (this.slideIndex = (this.slideIndex + 1) % this.slides.length), HERO_INTERVAL_MS);
  }

  private applySections(): void {
    const s = this.sections;
    const items = (key: string) => s[key]?.items ?? [];
    const linkOf = (i: { link_url: string | null; category_id: number | null }): HomeLink =>
      i.link_url ? (i.link_url.startsWith('#') ? { anchor: i.link_url.slice(1) } : { url: i.link_url }) : i.category_id ? { categoryId: i.category_id } : {};

    if (!this.isOn('deals')) this.tiles = [];
    else if (items('deals').length) {
      this.tiles = items('deals').slice(0, 3).map((i, idx) => ({
        eyebrow: i.eyebrow || '',
        title: i.title,
        note: i.subtitle || '',
        image: i.image_url ? resolveImageUrl(i.image_url) : FASHION_TILES[idx % FASHION_TILES.length].image,
        ...linkOf(i),
      }));
    }
    if (!this.isOn('perks')) this.services = [];
    else if (items('perks').length) {
      this.services = items('perks').slice(0, 4).map((i) => ({ icon: i.icon || 'bi-star', title: i.title, note: i.subtitle || '' }));
    }
    if (s['value']) {
      this.dealsTitle = s['value'].title || this.dealsTitle;
      this.dealsSubtitle = s['value'].subtitle || this.dealsSubtitle;
    }
    if (s['categories']) {
      this.categoriesTitle = s['categories'].title || this.categoriesTitle;
      this.categoriesCta = s['categories'].cta_label || this.categoriesCta;
    }
    this.valueCards = items('value').map((i) => ({
      title: i.title,
      subtitle: i.subtitle || '',
      image: i.image_url ? resolveImageUrl(i.image_url) : categoryImageFor(i.title),
      link: linkOf(i),
    }));
    const hot = s['hot_offers'];
    if (hot) {
      const hotLink = linkOf(hot);
      this.promo = {
        eyebrow: hot.eyebrow || FASHION_PROMO.eyebrow,
        title: hot.title || FASHION_PROMO.title,
        highlight: hot.highlight || FASHION_PROMO.highlight,
        cta: hot.cta_label || FASHION_PROMO.cta,
        image: hot.image_url ? resolveImageUrl(hot.image_url) : FASHION_PROMO.image,
        link: Object.keys(hotLink).length ? hotLink : DEFAULT_PROMO_LINK,
      };
    }
    if (s['brands']?.title) this.brandsTitle = s['brands'].title;
    if (s['brands']?.cta_label) this.brandsCta = s['brands'].cta_label;
    if (s['category_rows']?.title) this.rowsTitle = s['category_rows'].title;
    if (s['category_rows']?.cta_label) this.rowsCta = s['category_rows'].cta_label;
    this.brandCards = items('brands').map((i) => ({
      title: i.title,
      eyebrow: i.eyebrow || '',
      subtitle: i.subtitle || '',
      image: i.image_url ? resolveImageUrl(i.image_url) : '',
      link: linkOf(i),
    }));
  }

  /** One product row for each of the first top-level categories that has products. */
  private loadRows(): void {
    const picked = this.pickedCategories('category_rows');
    const top = this.isOn('category_rows') ? (picked.length ? picked.slice(0, 6) : this.categoryTree.slice(0, 4)) : [];
    if (!top.length) {
      this.rows = [];
      return;
    }
    forkJoin(
      top.map((category) =>
        this.api.productPage(this.shop.slug, { category: category.slug, limit: 10, sort: 'newest' }).pipe(
          map((page) => ({ category, products: page.data })),
          catchError(() => of({ category, products: [] as StoreProduct[] })),
        ),
      ),
    ).subscribe((rows) => (this.rows = rows.filter((r) => r.products.length)));
  }

  private loadBrands(): void {
    if (!this.brandsEnabled) return;
    this.api
      .brands(this.shop.slug)
      .pipe(catchError(() => of([] as StoreBrand[])))
      .subscribe((brands) => {
        this.brands = brands.slice(0, 12);
        this.topBrandIds = new Set(
          [...this.brands].sort((a, b) => b.product_count - a.product_count).slice(0, 3).map((b) => b.id),
        );
      });
  }
}
