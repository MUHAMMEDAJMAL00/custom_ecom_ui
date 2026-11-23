import { Component, Input } from '@angular/core';
import { HomeSections, StoreBanner, StoreCategory, StoreProduct, StorefrontBootstrap } from '../../core/models/storefront.model';
import { resolveImageUrl } from '../../core/utils/image.util';

interface ShowcaseCategory {
  name: string;
  image: string;
  tint: string;
}

@Component({
  standalone: false,
  selector: 'app-category-showcase-home',
  templateUrl: './category-showcase-home.component.html',
  styleUrls: ['./category-showcase-home.component.scss'],
})
export class CategoryShowcaseHomeComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categoryTree: StoreCategory[] = [];
  @Input() banners: StoreBanner[] = [];
  @Input() sections: HomeSections = {};
  @Input() products: StoreProduct[] = [];

  readonly fallbackCategories: ShowcaseCategory[] = [
    { name: 'Home & Living', image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400&h=400&q=75&auto=format&fit=crop', tint: '#efe8dc' },
    { name: 'Beauty', image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&q=75&auto=format&fit=crop', tint: '#fbe3ee' },
    { name: 'Sports', image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400&h=400&q=75&auto=format&fit=crop', tint: '#e4ebfb' },
    { name: 'Toys & Games', image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=400&h=400&q=75&auto=format&fit=crop', tint: '#fdeadd' },
    { name: 'Groceries', image: 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=400&h=400&q=75&auto=format&fit=crop', tint: '#e8f3e3' },
  ];

  get tenantName(): string { return this.bootstrap?.tenant?.name || 'TrendStore'; }
  get heroBanner(): StoreBanner | undefined { return this.banners[0]; }
  get prods(): StoreProduct[] { return this.products.slice(0, 6); }
  get currentYear(): number { return new Date().getFullYear(); }

  get displayCategories(): ShowcaseCategory[] {
    if (!this.categoryTree.length) return this.fallbackCategories;
    return this.categoryTree.slice(0, 5).map((cat, index) => ({
      name: cat.name,
      image: cat.image_url
        ? resolveImageUrl(cat.image_url)
        : this.fallbackCategories[index % this.fallbackCategories.length].image,
      tint: this.fallbackCategories[index % this.fallbackCategories.length].tint,
    }));
  }

  img(url: string | null | undefined): string { return resolveImageUrl(url); }

  discount(p: StoreProduct): number | null {
    const sp = Number(p.selling_price);
    const mrp = Number(p.mrp);
    if (!mrp || mrp <= sp) return null;
    return Math.round((1 - sp / mrp) * 100);
  }
}
