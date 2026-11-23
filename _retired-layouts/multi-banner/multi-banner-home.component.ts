import { Component, Input } from '@angular/core';
import { HomeSections, StoreBanner, StoreCategory, StoreProduct, StorefrontBootstrap } from '../../core/models/storefront.model';
import { resolveImageUrl } from '../../core/utils/image.util';

@Component({
  standalone: false,
  selector: 'app-multi-banner-home',
  templateUrl: './multi-banner-home.component.html',
  styleUrls: ['./multi-banner-home.component.scss'],
})
export class MultiBannerHomeComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'MultiStore'; }
  get mainBanner(): StoreBanner | undefined { return this.banners[0]; }
  get sideBanner1(): StoreBanner | undefined { return this.banners[1]; }
  get sideBanner2(): StoreBanner | undefined { return this.banners[2]; }
  get mainImg(): string {
    return this.banners[0]?.image_url
      ? resolveImageUrl(this.banners[0].image_url)
      : 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1400&q=75&auto=format&fit=crop';
  }
  get sideImg1(): string {
    return this.banners[1]?.image_url
      ? resolveImageUrl(this.banners[1].image_url)
      : 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=800&q=75&auto=format&fit=crop';
  }
  get sideImg2(): string {
    return this.banners[2]?.image_url
      ? resolveImageUrl(this.banners[2].image_url)
      : 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&q=75&auto=format&fit=crop';
  }
  get cats(): StoreCategory[] { return this.categoryTree.slice(0, 6); }
  get prods(): StoreProduct[] { return this.products.slice(0, 6); }
  get currentYear(): number { return new Date().getFullYear(); }

  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price); const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }
}
