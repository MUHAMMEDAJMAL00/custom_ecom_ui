import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import {
  HomeSection,
  HomeSectionItem,
  HomeSections,
  StoreBanner,
  StoreCategory,
  StoreProduct,
  StorefrontBootstrap,
} from '../../core/models/storefront.model';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { resolveImageUrl } from '../../core/utils/image.util';

/** Optional home sections any layout can switch on (they replaced the promotional layouts). */
export const ADDON_KEYS = ['sale_banner', 'promo_banners', 'deal_countdown', 'flash_sale', 'category_showcase', 'brand_showcase'] as const;
type AddonKey = (typeof ADDON_KEYS)[number];

interface Tile {
  eyebrow: string;
  title: string;
  text: string;
  image: string;
  open: () => void;
}

const TINTS = ['#fdeee8', '#eef3fb', '#f2eefb', '#eaf6ef', '#fdf5e2', '#fbeef3', '#eef7f8', '#f5f0ea'];

@Component({
  standalone: false,
  selector: 'app-home-addons',
  templateUrl: './home-addons.component.html',
  styleUrls: ['./home-addons.component.scss'],
})
export class HomeAddonsComponent implements OnInit, OnDestroy {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];

  clock = { h: '00', m: '00', s: '00' };
  private timer?: ReturnType<typeof setInterval>;

  constructor(private nav: ShopNavService) {}

  ngOnInit(): void {
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  /** Switched-on optional sections, in the shop's order. */
  get active(): { key: AddonKey; s: HomeSection }[] {
    return ADDON_KEYS
      .filter((key) => !!this.sections[key])
      .map((key) => ({ key, s: this.sections[key] }))
      .sort((a, b) => ((a.s as any).sort_order ?? 0) - ((b.s as any).sort_order ?? 0));
  }

  /** Deal of the Day + Flash Sale share one row when both have something to show. */
  get sideBySideDealFlash(): boolean {
    return !!this.sections['deal_countdown'] && !!this.sections['flash_sale'] && this.dealProducts.length > 0;
  }

  get themeVars(): Record<string, string> {
    const t = this.bootstrap?.theme;
    return {
      '--ad-primary': t?.primary || '#c8102e',
      '--ad-dark': t?.primary_dark || '#8b0a1e',
      '--ad-tint': t?.tint || '#f9e4e7',
      '--ad-text': t?.text || '#1f1f1f',
    };
  }

  // ── Countdown to midnight (deal of the day / flash sale) ──
  private tick(): void {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    const left = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
    const pad = (n: number) => String(n).padStart(2, '0');
    this.clock = { h: pad(Math.floor(left / 3600)), m: pad(Math.floor((left % 3600) / 60)), s: pad(left % 60) };
  }

  // ── Data for each section ──
  get dealProducts(): StoreProduct[] {
    return [...this.products]
      .filter((p) => this.discount(p))
      .sort((a, b) => (this.discount(b) ?? 0) - (this.discount(a) ?? 0))
      .slice(0, 4);
  }

  sectionImage(s: HomeSection, fallbackIndex = 0): string {
    if (s.image_url) return this.img(s.image_url);
    const banner = this.banners[fallbackIndex] || this.banners[0];
    if (banner?.image_url) return this.img(banner.image_url);
    const p = this.dealProducts[0] || this.products[0];
    return p?.image_url ? this.img(p.image_url) : '';
  }

  /** Promo grid: the section's cards, else the shop's hero banners. */
  promoTiles(s: HomeSection): Tile[] {
    if (s.items?.length) {
      return s.items.slice(0, 3).map((i) => ({
        eyebrow: i.eyebrow || '', title: i.title, text: i.subtitle || '',
        image: this.img(i.image_url), open: () => this.openItem(i),
      }));
    }
    return this.banners.filter((b) => b.image_url).slice(0, 3).map((b) => ({
      eyebrow: b.eyebrow || '', title: b.title, text: b.text || '',
      image: this.img(b.image_url), open: () => this.openBanner(b),
    }));
  }

  /** Category cards: the section's cards, else the shop's top categories. */
  categoryTiles(s: HomeSection): Tile[] {
    if (s.items?.length) {
      return s.items.slice(0, 8).map((i) => ({
        eyebrow: '', title: i.title, text: i.subtitle || '', image: this.img(i.image_url), open: () => this.openItem(i),
      }));
    }
    return this.categoryTree.slice(0, 8).map((c) => ({
      eyebrow: '', title: c.name, text: '', image: this.img(c.image_url), open: () => this.nav.open({ categoryId: c.id }),
    }));
  }

  /** Brand tiles: the section's cards (logo or name), else brands found on the products. */
  brandTiles(s: HomeSection): Tile[] {
    if (s.items?.length) {
      return s.items.slice(0, 12).map((i) => ({
        eyebrow: i.eyebrow || '', title: i.title, text: i.subtitle || '', image: this.img(i.image_url), open: () => this.openItem(i),
      }));
    }
    const names = [...new Set(this.products.map((p) => p.Brand?.name || p.brand).filter((n): n is string => !!n))];
    return names.slice(0, 12).map((name) => ({
      eyebrow: '', title: name, text: '', image: '', open: () => this.nav.search(name),
    }));
  }

  tint(i: number): string { return TINTS[i % TINTS.length]; }
  img(url: string | null | undefined): string { return url ? resolveImageUrl(url) : ''; }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price);
    const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }

  // ── Navigation ──
  openSection(s: HomeSection): void {
    if (s.category_id) this.nav.open({ categoryId: s.category_id });
    else this.nav.open({ url: s.link_url || '/catalog' });
  }
  openItem(i: HomeSectionItem): void {
    if (i.product_id) {
      const p = this.products.find((x) => x.id === i.product_id);
      if (p) { this.nav.product(p); return; }
    }
    if (i.category_id) this.nav.open({ categoryId: i.category_id });
    else this.nav.open({ url: i.link_url || '/catalog' });
  }
  openBanner(b: StoreBanner): void {
    if (b.link_url) this.nav.open({ url: b.link_url });
    else if (b.category_id) this.nav.open({ categoryId: b.category_id });
    else this.nav.open({ url: '/catalog' });
  }
  openProduct(p: StoreProduct): void { this.nav.product(p); }
}
