import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

/**
 * A scaled-down copy of each storefront layout (Default/Classic, Fashion, Electro,
 * Home & Living, Minimal, Grocery). Used by Create shop and by Website → Theme, so both
 * screens always show the same, accurate preview of the shop's own layout.
 *
 * Colours, button shape and button style come from `vars`: the --pv-* CSS variables the
 * parent computes from the theme (see previewVars in those screens).
 */
@Component({
  selector: 'app-layout-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './layout-preview.component.html',
  styleUrls: ['./layout-preview.component.scss'],
})
export class LayoutPreviewComponent {
  /** Storefront layout key: classic, default, marketplace, fashion, electro, home-living, minimal, grocery. */
  @Input() layout = 'default';
  /** --pv-* CSS variables (colours, button radius and style). */
  @Input() vars: Record<string, string> = {};
  /** Shop name shown in the preview header and footer. */
  @Input() shopName = '';

  /** Default and Marketplace render the Classic storefront. */
  get isClassicLike(): boolean {
    return !['fashion', 'electro', 'home-living', 'minimal', 'grocery'].includes(this.layout);
  }

  private img(id: string, w = 400, h = 400): string {
    return `https://images.unsplash.com/${id}?w=${w}&h=${h}&q=75&auto=format&fit=crop`;
  }

  /** Photo helpers used directly by the preview markup. */
  electroImg(id: string, w = 400, h = 400): string { return this.img(id, w, h); }
  fashionImg(id: string, w = 400, h = 400): string { return this.img(id, w, h); }
  classicImg(id: string, w = 400, h = 400): string { return this.img(id, w, h); }

  layoutImg(id: string): string {
    return `assets/demo/${id}.jpg`;
  }

  /** Sample products for the Electro preview. */
  readonly electroProducts = [
    { name: 'Wireless Headphones', brand: 'AUREX', price: '₹7,999', off: '33% OFF', image: this.img('photo-1505740420928-5e560c06d30e') },
    { name: '5G Smartphone', brand: 'VOLTIX', price: '₹18,999', off: '24% OFF', image: this.img('photo-1511707171634-5f897ff02aa9') },
    { name: 'LED Bulb (6 pack)', brand: 'LUMORA', price: '₹549', off: '39% OFF', image: this.img('photo-1532007271951-c487760934ae') },
  ];

  /** Sample products for the Fashion preview. */
  readonly fashionProducts = [
    { name: 'Floral Wrap Dress', brand: 'MAREA', price: '₹1,999', off: '30% OFF', image: this.img('photo-1483985988355-763728e1935b') },
    { name: 'Satin Evening Gown', brand: 'LUNORA', price: '₹3,499', off: '25% OFF', image: this.img('photo-1551232864-3f0890e580d9') },
    { name: 'Cotton Day Dress', brand: 'MAREA', price: '₹1,299', off: '35% OFF', image: this.img('photo-1469334031218-e382a71b716b') },
  ];

  /** Sample products for the Grocery preview. */
  readonly groceryProducts = [
    { name: 'Bananas 1kg', price: '₹59', image: this.img('photo-1571771894821-ce9b6c11b08e') },
    { name: 'Farm Milk 1L', price: '₹68', image: this.img('photo-1563636619-e9143da7973b') },
    { name: 'Sourdough Loaf', price: '₹89', image: this.img('photo-1509440159596-0249088772ff') },
  ];

  readonly groceryHero = this.img('photo-1542838132-92c53300491e', 400, 400);

  /** Sample content for the Default (classic) preview — same text and images as the Classic storefront. */
  readonly classicHero = {
    eyebrow: 'Look Good',
    title: 'Real Beauty',
    titleLine2: 'For Every You',
    text: 'Discover your unique beauty with premium skincare, makeup & more.',
    cta: 'Shop Now',
    script: 'Glow Naturally',
    model: this.img('photo-1519699047748-de8e457a634e'),
    products: this.img('photo-1629198688000-71f23e745b6e'),
  };

  readonly classicCategories = [
    { name: 'Makeup', image: this.img('photo-1512496015851-a90fb38ba796') },
    { name: 'Skincare', image: this.img('photo-1601049541289-9b1b7bbbfe19') },
    { name: 'Hair', image: this.img('photo-1527799820374-dcf8d9d4a388') },
    { name: 'Fragrance', image: this.img('photo-1541643600914-78b084683601') },
  ];

  readonly classicProducts = [
    { brand: 'MY SKIN', name: 'Winter Specials', price: 'Under ₹499', image: this.img('photo-1620916566398-39f1143ab7be') },
    { brand: 'GLOW EDIT', name: 'Eyeshadow', price: 'Under ₹599', image: this.img('photo-1515688594390-b649af70d282') },
    { brand: 'LUXE LINE', name: 'Lipstick', price: 'Under ₹399', image: this.img('photo-1586495777744-4413f21062fa') },
  ];
}
