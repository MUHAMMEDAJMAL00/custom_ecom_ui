import { Component, Input } from '@angular/core';
import { HomeSections, StoreBanner, StoreCategory, StoreProduct, StorefrontBootstrap } from '../../core/models/storefront.model';
import { resolveImageUrl } from '../../core/utils/image.util';

@Component({
  standalone: false,
  selector: 'app-mega-sale-home',
  templateUrl: './mega-sale-home.component.html',
  styleUrls: ['./mega-sale-home.component.scss'],
})
export class MegaSaleHomeComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  readonly perks = [
    { icon: 'bi-truck', label: 'Free Shipping', note: 'On orders above ₹999' },
    { icon: 'bi-arrow-repeat', label: 'Easy Returns', note: '7 days return' },
    { icon: 'bi-shield-check', label: 'Secure Payment', note: '100% secure' },
    { icon: 'bi-headset', label: '24/7 Support', note: 'Always here' },
  ];

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'MegaSale'; }
  get heroImg(): string {
    const url = this.banners[0]?.image_url;
    return url ? resolveImageUrl(url) : 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=1600&q=75&auto=format&fit=crop';
  }
  get heroBanner(): StoreBanner | undefined { return this.banners[0]; }
  get cats(): StoreCategory[] { return this.categoryTree.slice(0, 6); }
  get prods(): StoreProduct[] { return this.products.slice(0, 8); }
  get currentYear(): number { return new Date().getFullYear(); }
  get maxDiscount(): number {
    let max = 70;
    for (const p of this.products) {
      const sp = Number(p.selling_price); const mrp = Number(p.mrp);
      if (mrp > sp) { const d = Math.round((1 - sp / mrp) * 100); if (d > max) max = d; }
    }
    return max;
  }

  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price); const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }
}
