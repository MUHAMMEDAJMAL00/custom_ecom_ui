import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { HomeSections, StoreBanner, StoreCategory, StoreProduct, StorefrontBootstrap } from '../../core/models/storefront.model';
import { resolveImageUrl } from '../../core/utils/image.util';

@Component({
  standalone: false,
  selector: 'app-offer-countdown-home',
  templateUrl: './offer-countdown-home.component.html',
  styleUrls: ['./offer-countdown-home.component.scss'],
})
export class OfferCountdownHomeComponent implements OnInit, OnDestroy {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  days = '01'; hours = '12'; minutes = '45'; seconds = '30';
  private timer: ReturnType<typeof setInterval> | null = null;
  private remaining = 86400 + 12 * 3600 + 45 * 60 + 30;

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'FlashDeal'; }
  get heroImg(): string {
    const url = this.banners[0]?.image_url;
    return url ? resolveImageUrl(url) : 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1600&q=75&auto=format&fit=crop';
  }
  get heroBanner(): StoreBanner | undefined { return this.banners[0]; }
  get cats(): StoreCategory[] { return this.categoryTree.slice(0, 5); }
  get prods(): StoreProduct[] { return this.products.slice(0, 6); }
  get currentYear(): number { return new Date().getFullYear(); }
  get maxDiscount(): number {
    let max = 60;
    for (const p of this.products) {
      const sp = Number(p.selling_price); const mrp = Number(p.mrp);
      if (mrp > sp) { const d = Math.round((1 - sp / mrp) * 100); if (d > max) max = d; }
    }
    return max;
  }

  ngOnInit(): void {
    this.timer = setInterval(() => {
      this.remaining = Math.max(0, this.remaining - 1);
      const d = Math.floor(this.remaining / 86400);
      const h = Math.floor((this.remaining % 86400) / 3600);
      const m = Math.floor((this.remaining % 3600) / 60);
      const s = this.remaining % 60;
      this.days = String(d).padStart(2, '0');
      this.hours = String(h).padStart(2, '0');
      this.minutes = String(m).padStart(2, '0');
      this.seconds = String(s).padStart(2, '0');
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price); const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }
}
