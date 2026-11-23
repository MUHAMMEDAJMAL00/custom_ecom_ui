export interface HomeSectionItem {
  id: number;
  section_key: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  icon: string | null;
  image_url: string | null;
  style: 'round' | 'wide' | 'model' | null;
  tint: string | null;
  link_url: string | null;
  category_id: number | null;
  product_id: number | null;
  sort_order: number;
  is_active: number;
}

export interface HomeSection {
  id: number;
  section_key: string;
  name: string;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  highlight: string | null;
  cta_label: string | null;
  image_url: string | null;
  link_url: string | null;
  category_id: number | null;
  sort_order: number;
  is_active: number;
  items: HomeSectionItem[];
}

export type SectionField = 'eyebrow' | 'title' | 'subtitle' | 'highlight' | 'cta_label' | 'image_url' | 'link';
export type ItemField = 'eyebrow' | 'title' | 'subtitle' | 'icon' | 'image_url' | 'style' | 'tint' | 'link' | 'product_id';

/** What each home page section lets the admin edit, and what the fields mean there. */
export interface SectionConfig {
  /** Bootstrap icon shown in the section list */
  icon: string;
  hint: string;
  fields: SectionField[];
  fieldLabels?: Partial<Record<SectionField, string>>;
  /** Card editor; omitted for sections without cards */
  items?: {
    noun: string;
    fields: ItemField[];
    labels?: Partial<Record<ItemField, string>>;
    placeholders?: Partial<Record<ItemField, string>>;
  };
}

export const SECTION_CONFIG: Record<string, SectionConfig> = {
  deals: {
    icon: 'bi-lightning-charge',
    hint: 'Offer cards under "Limited Time Deals". Card style: round (small circle image), wide or model (large photo).',
    fields: ['title', 'cta_label', 'link'],
    fieldLabels: { cta_label: '"View all" label' },
    items: {
      noun: 'Deal',
      fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'style', 'link'],
      labels: { eyebrow: 'Small text', title: 'Offer', subtitle: 'Line' },
      placeholders: { eyebrow: 'Up to', title: '40% OFF', subtitle: 'On Makeup Essentials' },
    },
  },
  categories: {
    icon: 'bi-grid',
    hint: 'Small line, heading and "All products" label above the category strip.',
    fields: ['eyebrow', 'title', 'cta_label'],
    fieldLabels: { eyebrow: 'Small line', cta_label: '"All products" label' },
  },
  hero: {
    icon: 'bi-house-heart',
    hint: 'Fallback copy and image for the Minimal hero. Active Home Banners take priority; this is used when the shop has no banners.',
    fields: ['eyebrow', 'title', 'subtitle', 'highlight', 'cta_label', 'image_url', 'link'],
    fieldLabels: { highlight: 'Second title line', cta_label: 'Button label' },
  },
  featured: {
    icon: 'bi-star',
    hint: 'Products in the card on the hero photo. Add cards below to hand-pick them; leave empty to follow the newest products.',
    fields: ['eyebrow', 'title'],
    fieldLabels: { eyebrow: 'Small label above the name' },
    items: {
      noun: 'Featured product',
      fields: ['product_id', 'title', 'image_url'],
      labels: { product_id: 'Product', title: 'Card name (optional)', image_url: 'Card image (optional)' },
    },
  },
  new_arrivals: {
    icon: 'bi-stars',
    hint: 'Small line, heading and "View all" label above the newest products.',
    fields: ['eyebrow', 'title', 'cta_label', 'link'],
    fieldLabels: { eyebrow: 'Small line', cta_label: '"View all" label' },
  },
  most_loved: {
    icon: 'bi-heart',
    hint: 'Products in "Most Loved". Add cards below to hand-pick them; leave empty to rank by rating, then discount.',
    fields: ['eyebrow', 'title', 'cta_label', 'link'],
    fieldLabels: { eyebrow: 'Small line' },
    items: {
      noun: 'Most Loved product',
      fields: ['product_id', 'title', 'image_url'],
      labels: { product_id: 'Product', title: 'Card name (optional)', image_url: 'Card image (optional)' },
    },
  },
  newsletter: {
    icon: 'bi-envelope-heart',
    hint: 'Small line, heading, note and button label for the newsletter band. Sign-ups are saved to the shop newsletter list.',
    fields: ['eyebrow', 'title', 'subtitle', 'cta_label'],
    fieldLabels: { eyebrow: 'Small line', cta_label: 'Button label' },
  },
  packs: {
    icon: 'bi-gift',
    hint: 'Gift pack cards under "Dazzling Festive Packs". Tint is the card background colour.',
    fields: ['title', 'cta_label', 'link'],
    fieldLabels: { cta_label: '"View all" label' },
    items: {
      noun: 'Pack',
      fields: ['title', 'subtitle', 'image_url', 'tint', 'link'],
      placeholders: { title: 'Glow & Radiate', subtitle: 'Festive Pack', tint: '#fde3e3' },
    },
  },
  brands: {
    icon: 'bi-award',
    hint: 'Brand tiles in the "Big Brands" band.',
    fields: ['title'],
    items: {
      noun: 'Brand tile',
      fields: ['title', 'eyebrow', 'subtitle', 'image_url', 'link'],
      labels: { title: 'Brand name', eyebrow: 'Offer', subtitle: 'Note' },
      placeholders: { title: 'Glow Edit', eyebrow: 'Up to 50% OFF', subtitle: 'On glow essentials' },
    },
  },
  hot_offers: {
    icon: 'bi-fire',
    hint: 'The red "Season\'s Hottest Offers" band: small line, big title, offer line, button and image.',
    fields: ['eyebrow', 'title', 'highlight', 'cta_label', 'image_url', 'link'],
    fieldLabels: { eyebrow: 'Small line', highlight: 'Offer line', cta_label: 'Button label' },
  },
  value: {
    icon: 'bi-tags',
    hint: 'Cards in "More Beauty, Better Value". With no active cards the newest products are shown instead.',
    fields: ['title'],
    items: {
      noun: 'Value card',
      fields: ['title', 'subtitle', 'image_url', 'link', 'product_id'],
      labels: { title: 'Name', subtitle: 'Price label' },
      placeholders: { title: 'Lipstick', subtitle: 'Under ₹399' },
    },
  },
  luxe: {
    icon: 'bi-gem',
    hint: 'Premium band: heading, sub line, the photo cards, and the rewards line at the bottom ("Live Beauty Rewards | Up to 40% OFF" — the | splits it).',
    fields: ['title', 'subtitle', 'highlight'],
    fieldLabels: { subtitle: 'Sub line', highlight: 'Rewards line' },
    items: {
      noun: 'Luxe card',
      fields: ['title', 'subtitle', 'image_url', 'link'],
      placeholders: { title: 'Glow 100%', subtitle: 'Luxury Skincare' },
    },
  },
  perks: {
    icon: 'bi-patch-check',
    hint: 'Icons row inside the Luxe band. Icon is a Bootstrap icon name, e.g. bi-truck, bi-gift, bi-stars.',
    fields: [],
    items: {
      noun: 'Perk',
      fields: ['icon', 'title', 'subtitle'],
      labels: { subtitle: 'Note' },
      placeholders: { icon: 'bi-truck', title: 'Free Shipping', subtitle: 'On orders ₹999+' },
    },
  },
  stories: {
    icon: 'bi-camera-reels',
    hint: 'Link buttons under "Spotlight Stories".',
    fields: ['title'],
    items: { noun: 'Story link', fields: ['title', 'link'], labels: { title: 'Label' }, placeholders: { title: 'Glam Hub' } },
  },
  trending: {
    icon: 'bi-graph-up-arrow',
    hint: 'The wide "Trending" banner below the story links: title, second line, offer and up to 3 images.',
    fields: ['title', 'subtitle', 'highlight', 'link'],
    fieldLabels: { subtitle: 'Second line', highlight: 'Offer' },
    items: { noun: 'Image', fields: ['image_url', 'title'], labels: { title: 'Description' } },
  },
  connect: {
    icon: 'bi-people',
    hint: '"Connect With Us" heading and the photos behind it.',
    fields: ['title'],
    items: { noun: 'Photo', fields: ['image_url', 'title'], labels: { title: 'Description' } },
  },

  // ── Optional sections: work with every layout, hidden until switched on ──
  sale_banner: {
    icon: 'bi-megaphone',
    hint: 'Optional section. A bold sale banner in your main colour. Add perk cards (icon, title, note) to show a perks strip under it. With no image, your first hero banner is used.',
    fields: ['eyebrow', 'highlight', 'title', 'subtitle', 'cta_label', 'image_url', 'link'],
    fieldLabels: { eyebrow: 'Badge', highlight: 'Big offer line', title: 'Headline', subtitle: 'Small print' },
    items: {
      noun: 'Perk',
      fields: ['icon', 'title', 'subtitle'],
      labels: { subtitle: 'Note' },
      placeholders: { icon: 'bi-truck', title: 'Free Shipping', subtitle: 'On orders above ₹999' },
    },
  },
  promo_banners: {
    icon: 'bi-columns-gap',
    hint: 'Optional section. Up to 3 banners: the first is large, the next two stack beside it. With no cards, your hero banners are used.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: 'Button label' },
    items: {
      noun: 'Banner',
      fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'link'],
      labels: { eyebrow: 'Small line', subtitle: 'Offer line' },
      placeholders: { eyebrow: 'Summer Vibes', title: 'Up to 40% OFF', subtitle: 'On outdoor furniture' },
    },
  },
  deal_countdown: {
    icon: 'bi-lightning-charge',
    hint: 'Optional section. A "Deal of the Day" row with a countdown to midnight. Your 4 products with the biggest discount are shown automatically.',
    fields: ['title', 'subtitle', 'cta_label', 'link'],
    fieldLabels: { cta_label: '"View all" label' },
  },
  flash_sale: {
    icon: 'bi-stopwatch',
    hint: 'Optional section. A dark flash-sale band with a live countdown to midnight. With no image, your second hero banner is used.',
    fields: ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'image_url', 'link'],
    fieldLabels: { eyebrow: 'Small line', highlight: 'Offer line', subtitle: 'Note' },
  },
  category_showcase: {
    icon: 'bi-grid-3x3-gap',
    hint: 'Optional section. Pastel category cards. With no cards, your top 8 categories are shown automatically.',
    fields: ['title', 'subtitle'],
    items: {
      noun: 'Category card',
      fields: ['title', 'image_url', 'link'],
      placeholders: { title: 'Living Room' },
    },
  },
  brand_showcase: {
    icon: 'bi-award',
    hint: 'Optional section. A "Top Brands" panel with brand tiles. Add a card per brand (logo image or just the name). With no cards, brands found on your products are shown.',
    fields: ['title', 'subtitle', 'cta_label', 'link'],
    fieldLabels: { cta_label: 'Button label' },
    items: {
      noun: 'Brand',
      fields: ['title', 'image_url', 'link'],
      labels: { title: 'Brand name', image_url: 'Logo' },
      placeholders: { title: 'Studio Blanc' },
    },
  },
};

// Site-wide copy (announcement bar and footer); used by layouts that render them from sections.
SECTION_CONFIG['announcement'] = {
  icon: 'bi-megaphone',
  hint: 'The thin bar above the header, on every page. Switch the section off to remove the bar.',
  fields: ['title', 'cta_label', 'link'],
  fieldLabels: { title: 'Bar text', cta_label: 'Right link label (empty = no link)' },
};
SECTION_CONFIG['footer'] = {
  icon: 'bi-layout-text-window-reverse',
  hint: 'Footer texts on every page. Add a card per social link (icon such as bi-instagram, bi-facebook, bi-pinterest, bi-youtube, bi-whatsapp and its web address). No cards = no social icons.',
  fields: ['eyebrow', 'subtitle', 'highlight', 'cta_label'],
  fieldLabels: { eyebrow: 'Small line above the shop name', subtitle: 'About text', highlight: 'Opening hours', cta_label: 'Bottom note' },
  items: {
    noun: 'Social link',
    fields: ['icon', 'title', 'link'],
    labels: { title: 'Name (for screen readers)' },
    placeholders: { icon: 'bi-instagram', title: 'Instagram' },
  },
};

const PRODUCT_CARD: SectionConfig['items'] = {
  noun: 'Product',
  fields: ['product_id', 'title', 'image_url'],
  labels: {
    product_id: 'Product',
    title: 'Home page card name (optional)',
    image_url: 'Home page image (optional)',
  },
};
const CATEGORY_CARD: SectionConfig['items'] = {
  noun: 'Category card',
  fields: ['link', 'title', 'image_url'],
  labels: { title: 'Card name (optional)', image_url: 'Card photo (optional)' },
};

// Blocks used by the Home & Living layout
SECTION_CONFIG['looks'] = {
  icon: 'bi-cursor',
  hint: 'Room photo with clickable markers and the product list beside it. Add up to 3 product cards (one per marker); none = your first 3 products. No photo = a banner photo.',
  fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'image_url', 'link'],
  fieldLabels: { subtitle: 'Text', cta_label: 'Button label', image_url: 'Room photo' },
  items: { ...PRODUCT_CARD!, noun: 'Look product' },
};
SECTION_CONFIG['decor_band'] = {
  icon: 'bi-lamp',
  hint: 'Dark band with two category photos. A "|" in the title breaks the line; the second title line is optional. Add 2 category cards; none = your décor sub-categories.',
  fields: ['eyebrow', 'title', 'highlight', 'subtitle', 'cta_label', 'link'],
  fieldLabels: { highlight: 'Second title line', subtitle: 'Text', cta_label: 'Button label' },
  items: CATEGORY_CARD,
};
SECTION_CONFIG['consult'] = {
  icon: 'bi-chat-heart',
  hint: 'Styling-help panel. Each line of the text is a paragraph. Button link: a page (/catalog), tel:+91…, mailto:… or a web address; empty = your shop phone or email. No photo = a banner photo.',
  fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'image_url', 'link'],
  fieldLabels: { subtitle: 'Text (one paragraph per line)', cta_label: 'Button label', image_url: 'Photo' },
};
SECTION_CONFIG['gallery'] = {
  icon: 'bi-images',
  hint: 'Photo gallery "Get Inspired". Add up to 5 product cards; none = your 5 latest products with photos.',
  fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'link'],
  fieldLabels: { subtitle: 'Sub line', cta_label: 'Link label' },
  items: { ...PRODUCT_CARD!, noun: 'Gallery product' },
};

/** Home & Living layout: one section per block of its home page and site-wide parts. */
export const HOME_LIVING_SECTION_CONFIG: Partial<Record<string, SectionConfig>> = {
  hero: {
    ...SECTION_CONFIG['hero'],
    hint: 'Used when the shop has no Home Banners (each banner is one full-screen slide). "Second link" is the small link next to the button; empty hides it.',
    fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'highlight', 'image_url', 'link'],
    fieldLabels: { subtitle: 'Text', cta_label: 'Button label', highlight: 'Second link label' },
  },
  new_arrivals: {
    icon: 'bi-stars',
    hint: '"Our Newest In": 3 large tiles. Pinned products come first, the rest are your newest products.',
    fields: ['eyebrow', 'title', 'cta_label'],
    fieldLabels: { cta_label: 'Tile link label' },
    items: { ...PRODUCT_CARD!, noun: 'Pinned product' },
  },
  most_loved: {
    icon: 'bi-heart',
    hint: '"Shop Our Bestsellers" carousel (4 per page, up to 12). Hand-picked products come first.',
    fields: ['eyebrow', 'title', 'cta_label'],
    fieldLabels: { cta_label: 'Cart button label' },
    items: { ...PRODUCT_CARD!, noun: 'Bestseller' },
  },
  categories: {
    icon: 'bi-grid',
    hint: 'Category tiles (up to 6). Add a card per category to choose them and their order; none = your first 6 departments.',
    fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'link'],
    fieldLabels: { subtitle: 'Sub line', cta_label: 'Link label' },
    items: CATEGORY_CARD,
  },
  newsletter: {
    ...SECTION_CONFIG['newsletter'],
    hint: 'Newsletter block in the footer of every page. Sign-ups go to the shop newsletter list. Switch off to hide it.',
    fields: ['eyebrow', 'title', 'subtitle', 'highlight', 'cta_label'],
    fieldLabels: { eyebrow: 'Small line', subtitle: 'Text', highlight: 'Small note under the field', cta_label: 'Button label (screen readers)' },
  },
  footer: {
    ...SECTION_CONFIG['footer'],
    fields: ['eyebrow', 'subtitle', 'highlight', 'title', 'cta_label'],
    fieldLabels: {
      eyebrow: 'Small line above the shop name', subtitle: 'About text', highlight: 'Opening hours',
      title: 'Extra line under "Talk to us"', cta_label: 'Bottom note',
    },
  },
};

SECTION_CONFIG['hero_badges'] = {
  icon: 'bi-patch-check',
  hint: 'Round stamp and the delivery badge on the hero photo. Empty a field to hide that badge; switch off to hide both.',
  fields: ['title', 'subtitle', 'highlight'],
  fieldLabels: { title: 'Stamp big text (e.g. 100%)', subtitle: 'Stamp small text', highlight: 'Badge text' },
};
SECTION_CONFIG['trust'] = {
  icon: 'bi-star',
  hint: 'Small trust line under the hero buttons (product photos + rating). Switch off to hide it.',
  fields: ['eyebrow', 'title', 'subtitle'],
  fieldLabels: { eyebrow: 'Rating (e.g. 4.8)', title: 'Text after the rating', subtitle: 'Small line' },
};

/** Electro layout. */
export const ELECTRO_SECTION_CONFIG: Partial<Record<string, SectionConfig>> = {
  hero: {
    ...SECTION_CONFIG['hero'],
    hint: 'Used when the shop has no Home Banners: one slide with this copy and photo. With banners, each banner is a slide.',
    fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'image_url', 'link'],
    fieldLabels: { subtitle: 'Text', cta_label: 'Button label' },
  },
  deals: {
    ...SECTION_CONFIG['deals'],
    hint: 'The 2 promo tiles beside the hero slider. Switch off to hide them.',
    fields: [],
    items: { ...SECTION_CONFIG['deals'].items!, fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'link'], labels: { eyebrow: 'Tag', title: 'Title', subtitle: 'Line' } },
  },
  perks: { ...SECTION_CONFIG['perks'], hint: 'The 4-icon service strip under the hero (icon such as bi-truck). Switch off to hide it.' },
  categories: {
    icon: 'bi-grid',
    hint: 'Category tiles. Add a card per category to choose them and their order (optional own name/photo); none = all top categories.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: '"All products" label (empty = hidden)' },
    items: { noun: 'Category card', fields: ['link', 'title', 'image_url'], labels: { title: 'Card name (optional)', image_url: 'Card photo (optional)' } },
  },
  value: {
    ...SECTION_CONFIG['value'],
    hint: '"Deals of the day" product row. Add product cards to pin products first; the rest are your biggest discounts.',
    fields: ['title', 'subtitle'],
    items: { noun: 'Pinned product', fields: ['product_id'], labels: { product_id: 'Product' } },
  },
  hot_offers: { ...SECTION_CONFIG['hot_offers'], hint: 'The wide promo band: small line, title, offer line, button and photo. Switch off to hide it.' },
  category_rows: {
    icon: 'bi-collection',
    hint: 'One product row per category (newest products). Add a card per category to choose the rows (up to 6); none = your first top categories.',
    fields: ['cta_label'],
    fieldLabels: { cta_label: '"View all" label' },
    items: { noun: 'Row category', fields: ['link', 'title'], labels: { title: 'Row name (optional)' } },
  },
  brands: {
    ...SECTION_CONFIG['brands'],
    hint: 'Brand tiles from your Brands list. Heading and the link label on each tile. Switch off to hide them.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: 'Link label on each tile' },
    items: undefined,
  },
  newsletter: {
    ...SECTION_CONFIG['newsletter'],
    hint: 'The newsletter band above the footer on every page. Switch off to hide it.',
    fields: ['title', 'subtitle', 'cta_label'],
    fieldLabels: { subtitle: 'Note', cta_label: 'Button label' },
  },
  footer: {
    ...SECTION_CONFIG['footer'],
    fields: ['subtitle', 'cta_label'],
    fieldLabels: { subtitle: 'About text', cta_label: 'Payment line (bottom)' },
  },
};

/** Classic and Default layouts. */
export const CLASSIC_SECTION_CONFIG: Partial<Record<string, SectionConfig>> = {
  offers: {
    icon: 'bi-ticket-perforated',
    hint: 'Offer strips under the hero (up to 4). With no cards: free shipping, secure checkout and returns. Switch off to hide them.',
    fields: [],
    items: {
      noun: 'Offer strip',
      fields: ['icon', 'title', 'eyebrow', 'subtitle'],
      labels: { eyebrow: 'Highlight (after the |)', subtitle: 'Note' },
      placeholders: { icon: 'bi-truck', title: 'Free Shipping', eyebrow: 'Above ₹999', subtitle: 'On every order across the shop' },
    },
  },
  categories: {
    icon: 'bi-grid',
    hint: 'Round category tiles (up to 8). Add a card per category to choose them and their order; none = your first 8 departments.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: '"View All" label (empty = hidden)' },
    items: { noun: 'Category card', fields: ['link', 'title', 'image_url'], labels: { title: 'Card name (optional)', image_url: 'Card photo (optional)' } },
  },
  packs: {
    ...SECTION_CONFIG['packs'],
    fields: ['title', 'cta_label', 'highlight', 'link'],
    fieldLabels: { cta_label: '"View all" label', highlight: 'Button on each card' },
  },
  luxe: {
    ...SECTION_CONFIG['luxe'],
    fields: ['title', 'subtitle', 'highlight', 'cta_label'],
    fieldLabels: { subtitle: 'Sub line', highlight: 'Rewards line', cta_label: 'Button on each card' },
  },
  connect: {
    ...SECTION_CONFIG['connect'],
    hint: '"Connect With Us" heading and photos. The icons are your social links from the Footer section.',
  },
  newsletter: {
    ...SECTION_CONFIG['newsletter'],
    hint: 'Newsletter text and button in the footer. Switch off to hide the sign-up form.',
    fields: ['subtitle', 'cta_label'],
    fieldLabels: { subtitle: 'Text', cta_label: 'Button label' },
  },
  footer: {
    ...SECTION_CONFIG['footer'],
    hint: 'About text (shown when the newsletter is off) and your social links (one card each: icon such as bi-instagram + web address).',
    fields: ['subtitle'],
    fieldLabels: { subtitle: 'About text' },
  },
};

/** Grocery layout: one section per block of its home page and its header/footer. */
export const GROCERY_SECTION_CONFIG: Partial<Record<string, SectionConfig>> = {
  hero: {
    ...SECTION_CONFIG['hero'],
    hint: 'Hero copy. Home Banners give the photos (and their own copy); with no banners this text and photo are used. "Second link" is the small link next to the button.',
    fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'highlight', 'image_url', 'link'],
    fieldLabels: { subtitle: 'Text', cta_label: 'Button label', highlight: 'Second link label' },
  },
  featured: {
    ...SECTION_CONFIG['featured'],
    hint: 'The "Today\'s pick" product card on the hero. Add product cards to choose them (one per slide); none = follows the slide. Switch off to hide it.',
    fields: ['eyebrow'],
    fieldLabels: { eyebrow: 'Card label' },
  },
  perks: { ...SECTION_CONFIG['perks'], hint: 'The 4 coloured service cards under the hero (icon such as bi-clock). Switch off to hide them.' },
  categories: {
    ...SECTION_CONFIG['categories'],
    hint: 'Department tiles (up to 6). Add a card per category to choose them and their order; none = your first 6 departments.',
    fields: ['eyebrow', 'title', 'cta_label', 'link'],
    fieldLabels: { eyebrow: 'Small line', cta_label: 'Link label' },
    items: { noun: 'Category card', fields: ['link', 'title', 'image_url'], labels: { title: 'Card name (optional)', image_url: 'Card photo (optional)' } },
  },
  deals: {
    ...SECTION_CONFIG['deals'],
    hint: 'Two large department photos ("Shop by department"). Add 2 cards with a photo and a link.',
    fields: ['eyebrow', 'title', 'cta_label', 'link'],
    fieldLabels: { eyebrow: 'Small line', cta_label: 'Link label' },
    items: { noun: 'Department', fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'link'], labels: { eyebrow: 'Small line', subtitle: 'Line' } },
  },
  new_arrivals: {
    ...SECTION_CONFIG['new_arrivals'],
    hint: 'Product grid with filter tabs (8 products). Pinned products come first, then the newest.',
    fields: ['eyebrow', 'title', 'cta_label', 'link'],
    items: { noun: 'Pinned product', fields: ['product_id', 'title', 'image_url'], labels: { product_id: 'Product', title: 'Card name (optional)', image_url: 'Card image (optional)' } },
  },
  newsletter: {
    ...SECTION_CONFIG['newsletter'],
    hint: 'Newsletter column in the footer. Sign-ups go to the shop newsletter list. Switch off to hide it.',
    fields: ['title', 'subtitle', 'cta_label'],
    fieldLabels: { subtitle: 'Text', cta_label: 'Button label (screen readers)' },
  },
  announcement: {
    ...SECTION_CONFIG['announcement'],
    fields: ['title', 'subtitle', 'highlight', 'cta_label', 'link'],
    fieldLabels: { title: 'Left text', subtitle: 'Middle text', highlight: 'Note in the menu bar', cta_label: 'Right link label' },
  },
  footer: {
    ...SECTION_CONFIG['footer'],
    fields: ['eyebrow', 'subtitle', 'cta_label'],
    fieldLabels: { eyebrow: 'Small line above the shop name', subtitle: 'About text', cta_label: 'Bottom note' },
  },
};

/** Minimal layout: hints match what the Minimal storefront shows, and the extra card types it supports. */
export const MINIMAL_SECTION_CONFIG: Partial<Record<string, SectionConfig>> = {
  hero: {
    ...SECTION_CONFIG['hero'],
    hint: 'Used only when the shop has no Home Banners: copy and photo of the big split hero. With banners, each banner is one slide.',
  },
  featured: {
    ...SECTION_CONFIG['featured'],
    hint: 'The small product card on the hero photo. Add cards to hand-pick products (one per slide); leave empty to follow the slide\'s category. Switch off to hide the card.',
  },
  perks: {
    ...SECTION_CONFIG['perks'],
    hint: 'The 4-icon service strip under the hero. Icon is a Bootstrap icon name, e.g. bi-truck. Switch off to hide the strip.',
  },
  categories: {
    ...SECTION_CONFIG['categories'],
    hint: 'Category cards. Add a card per category (pick it under Link) to choose which ones and their order, with an optional own name and photo. No cards = your first 5 departments.',
    fields: ['eyebrow', 'title', 'cta_label', 'link'],
    fieldLabels: { eyebrow: 'Small line', cta_label: '"All categories" label' },
    items: {
      noun: 'Category card',
      fields: ['link', 'title', 'image_url'],
      labels: { title: 'Card name (optional)', image_url: 'Card photo (optional)' },
    },
  },
  new_arrivals: {
    ...SECTION_CONFIG['new_arrivals'],
    hint: 'Product row of 8. Products you add here are shown first; the rest are filled with your newest products.',
    items: {
      noun: 'Pinned product',
      fields: ['product_id', 'title', 'image_url'],
      labels: { product_id: 'Product', title: 'Card name (optional)', image_url: 'Card image (optional)' },
    },
  },
  deals: {
    ...SECTION_CONFIG['deals'],
    hint: 'The two full-width photo rows ("edits"). Add up to 2 cards; with none, your 2nd and 3rd banners are used. The section button label is used on each row.',
    fields: ['cta_label'],
    fieldLabels: { cta_label: 'Button label on each row' },
    items: {
      noun: 'Edit row',
      fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'link'],
      labels: { eyebrow: 'Small line', title: 'Heading', subtitle: 'Text' },
      placeholders: { eyebrow: 'The linen edit', title: 'Made for slow mornings', subtitle: 'Breathable pieces for warm days' },
    },
  },
  most_loved: {
    ...SECTION_CONFIG['most_loved'],
    hint: 'Product row "Most Loved". Add cards to hand-pick products; leave empty to rank by rating, then discount.',
  },
  brands: {
    ...SECTION_CONFIG['brands'],
    hint: 'The line of brand names. Add a card per brand (name + link); leave empty to list brands found on your products.',
    fields: ['title'],
    fieldLabels: { title: 'Small heading' },
    items: { noun: 'Brand', fields: ['title', 'link'], labels: { title: 'Brand name' }, placeholders: { title: 'Linen & Co' } },
  },
  newsletter: {
    ...SECTION_CONFIG['newsletter'],
    hint: 'The newsletter band near the bottom. Sign-ups are saved to the shop newsletter list. Switch off to hide it.',
  },
};

/** Fashion layout only exposes fields its storefront actually renders. */
export const FASHION_SECTION_CONFIG: Partial<Record<string, SectionConfig>> = {
  deals: {
    ...SECTION_CONFIG['deals'],
    hint: 'The offer tiles beside the hero (up to 3). With no cards, the built-in tiles show; switch off to hide them.',
    fields: [],
    items: {
      ...SECTION_CONFIG['deals'].items!,
      fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'link'],
    },
  },
  value: {
    ...SECTION_CONFIG['value'],
    hint: 'Heading and sub-line for "Style of the week". Leave the cards empty to show products with the biggest discount automatically.',
    fields: ['title', 'subtitle'],
    items: {
      ...SECTION_CONFIG['value'].items!,
      fields: ['title', 'subtitle', 'image_url', 'link'],
      labels: { title: 'Card title', subtitle: 'Sub-line' },
      placeholders: { title: 'The evening edit', subtitle: 'Occasion wear' },
    },
  },
  hero: {
    ...SECTION_CONFIG['hero'],
    hint: 'Used when the shop has no Home Banners: one big slide with this copy and photo. With banners, each banner is a slide.',
    fields: ['eyebrow', 'title', 'subtitle', 'cta_label', 'image_url', 'link'],
    fieldLabels: { subtitle: 'Text', cta_label: 'Button label' },
  },
  perks: {
    ...SECTION_CONFIG['perks'],
    hint: 'The 4-icon service strip under the hero (icon such as bi-truck). Switch off to hide it.',
  },
  categories: {
    ...SECTION_CONFIG['categories'],
    hint: 'Round category strip. Add a card per category to choose them and their order (optional own name/photo); none = all top categories.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: '"All products" label' },
    items: {
      noun: 'Category card',
      fields: ['link', 'title', 'image_url'],
      labels: { title: 'Card name (optional)', image_url: 'Card photo (optional)' },
    },
  },
  hot_offers: {
    ...SECTION_CONFIG['hot_offers'],
    hint: 'The season-sale promo band: small line, title, offer line, button and photo. Switch off to hide it.',
  },
  category_rows: {
    icon: 'bi-collection',
    hint: '"Shop the edit": one tab per category with its newest products. Add a card per category to choose the tabs (up to 6); none = your first top categories.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: '"View all" label' },
    items: { noun: 'Tab category', fields: ['link', 'title'], labels: { title: 'Tab name (optional)' } },
  },
  newsletter: {
    ...SECTION_CONFIG['newsletter'],
    hint: 'The coloured newsletter band above the footer on every page. Switch off to hide it.',
    fields: ['title', 'subtitle', 'cta_label'],
    fieldLabels: { subtitle: 'Note', cta_label: 'Button label' },
  },
  footer: {
    ...SECTION_CONFIG['footer'],
    fields: ['subtitle', 'cta_label'],
    fieldLabels: { subtitle: 'About text', cta_label: 'Payment line (bottom)' },
  },
  brands: {
    ...SECTION_CONFIG['brands'],
    hint: 'Heading for "Shop by Label". Leave the cards empty to show the shop’s Brands automatically.',
    fields: ['title', 'cta_label'],
    fieldLabels: { cta_label: '"All labels" link' },
    items: {
      ...SECTION_CONFIG['brands'].items!,
      fields: ['eyebrow', 'title', 'subtitle', 'image_url', 'link'],
      labels: { eyebrow: 'Small text', title: 'Label name', subtitle: 'Note' },
    },
  },
};
