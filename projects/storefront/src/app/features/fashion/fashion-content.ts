// Fashion template content: starter visuals shown until the shop adds its own banners
// and Home Sections cards (Website → Home Banners / Home Sections). Images: local demo assets.

import { HomeLink } from '../classic/classic-content';

export function unsplash(id: string, width = 600, height?: number): string {
  void width;
  void height;
  return `assets/demo/${id}.jpg`;
}

export interface FashionSlide extends HomeLink {
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  image: string;
}

export interface FashionTile extends HomeLink {
  eyebrow: string;
  title: string;
  note: string;
  image: string;
}

export interface FashionService {
  icon: string;
  title: string;
  note: string;
}

export const FASHION_SLIDES: FashionSlide[] = [
  {
    eyebrow: 'New season',
    title: 'Dresses for every occasion',
    text: 'From everyday casuals to evening wear, curated for you.',
    cta: 'Shop now',
    image: unsplash('photo-1490481651871-ab68de25d43d', 1400, 700),
    keywords: [],
  },
  {
    eyebrow: 'Just dropped',
    title: 'The weekend edit',
    text: 'Fresh prints and silhouettes, made to move with you.',
    cta: 'Explore dresses',
    image: unsplash('photo-1515372039744-b8f02a3ae446', 1400, 700),
    keywords: ['dress', 'dresses'],
  },
];

export const FASHION_TILES: FashionTile[] = [
  { eyebrow: 'Up to 40% off', title: 'Evening Dresses', note: 'Occasion wear, made to shine', image: unsplash('photo-1551232864-3f0890e580d9', 600, 400), keywords: ['evening', 'party', 'gown'] },
  { eyebrow: 'Everyday staples', title: 'Casual Dresses', note: 'Comfortable, breathable fabrics', image: unsplash('photo-1469334031218-e382a71b716b', 600, 400), keywords: ['casual', 'daywear'] },
  { eyebrow: 'Festive edit', title: 'Ethnic Wear', note: 'Kurtis, sarees and more', image: unsplash('photo-1445205170230-053b83016050', 900, 400), keywords: ['ethnic', 'kurti', 'saree'] },
];

export const FASHION_SERVICES: FashionService[] = [
  { icon: 'bi-truck', title: 'Free delivery', note: 'On orders above 999' },
  { icon: 'bi-arrow-repeat', title: 'Easy returns', note: '7-day size exchange' },
  { icon: 'bi-credit-card', title: 'Secure payment', note: 'Cards, UPI and wallets' },
  { icon: 'bi-award', title: 'Quality checked', note: 'Every piece, hand inspected' },
];

export const FASHION_PROMO = {
  eyebrow: 'Limited time',
  title: 'End of Season Sale',
  highlight: 'Up to 50% OFF on dresses',
  cta: 'Shop the sale',
  image: unsplash('photo-1434389677669-e08b4cac3105', 900, 600),
};

/** Category tile image when a category has none: matched by name. */
export const CATEGORY_IMAGES: { keywords: string[]; image: string }[] = [
  { keywords: ['dress', 'dresses', 'gown'], image: unsplash('photo-1483985988355-763728e1935b', 300, 300) },
  { keywords: ['evening', 'party'], image: unsplash('photo-1551232864-3f0890e580d9', 300, 300) },
  { keywords: ['casual', 'day'], image: unsplash('photo-1469334031218-e382a71b716b', 300, 300) },
  { keywords: ['top', 'blouse', 'shirt'], image: unsplash('photo-1529139574466-a303027c1d8b', 300, 300) },
  { keywords: ['ethnic', 'traditional', 'saree', 'kurti'], image: unsplash('photo-1445205170230-053b83016050', 300, 300) },
  { keywords: ['bag', 'handbag', 'accessor'], image: unsplash('photo-1560243563-062bfc001d68', 300, 300) },
  { keywords: ['jewel', 'jewellery', 'jewelry'], image: unsplash('photo-1515372039744-b8f02a3ae446', 300, 300) },
  { keywords: ['footwear', 'shoe', 'heel', 'sandal'], image: unsplash('photo-1566174053879-31528523f8ae', 300, 300) },
];

export function categoryImageFor(name: string): string {
  const lower = name.toLowerCase();
  return (
    CATEGORY_IMAGES.find((c) => c.keywords.some((k) => lower.includes(k)))?.image ??
    unsplash('photo-1483985988355-763728e1935b', 300, 300)
  );
}
