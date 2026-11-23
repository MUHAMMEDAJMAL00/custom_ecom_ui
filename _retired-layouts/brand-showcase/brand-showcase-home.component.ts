import { Component, Input } from '@angular/core';
import { HomeSections, StoreBanner, StoreCategory, StoreProduct, StorefrontBootstrap } from '../../core/models/storefront.model';
import { resolveImageUrl } from '../../core/utils/image.util';

@Component({
  standalone: false,
  selector: 'app-brand-showcase-home',
  templateUrl: './brand-showcase-home.component.html',
  styleUrls: ['./brand-showcase-home.component.scss'],
})
export class BrandShowcaseHomeComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  readonly fallbackBrands = ['Nike', 'Adidas', 'Puma', 'Samsung', 'Xiaomi', 'Apple', 'Sony', 'Boat'];

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'OurBrands'; }
  get heroImg(): string {
    const url = this.banners[0]?.image_url;
    return url ? resolveImageUrl(url) : 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1600&q=75&auto=format&fit=crop';
  }
  get heroBanner(): StoreBanner | undefined { return this.banners[0]; }
  get cats(): StoreCategory[] { return this.categoryTree.slice(0, 6); }
  get prods(): StoreProduct[] { return this.products.slice(0, 6); }
  get currentYear(): number { return new Date().getFullYear(); }

  get brands(): string[] {
    const fromProducts = [...new Set(this.products.map(p => p.brand).filter(Boolean) as string[])];
    return fromProducts.length >= 4 ? fromProducts.slice(0, 8) : this.fallbackBrands;
  }

  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price); const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }
}
