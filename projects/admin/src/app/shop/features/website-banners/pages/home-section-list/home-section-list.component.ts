import { storefrontLink } from '../../../../core/utils/shop-url';
import { TenantAuthService } from '../../../../../core/services/tenant-auth.service';
import { storefrontLayoutName } from '../../../../../layout/tenant-nav-config';
import { Component, ElementRef, HostListener, OnInit, QueryList, ViewChildren } from '@angular/core';
import { forkJoin } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { ApiService } from '../../../../core/services/api.service';
import { ConfirmService } from '../../../../core/services/confirm.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { Category } from '../../../categories/models/category.model';
import { Product } from '../../../products/models/product.model';
import { ProductsService } from '../../../products/services/products.service';
import { BannersService } from '../../services/banners.service';
import { HomeSectionsService } from '../../services/home-sections.service';
import {
  FASHION_SECTION_CONFIG,
  HomeSection,
  HomeSectionItem,
  CLASSIC_SECTION_CONFIG,
  ELECTRO_SECTION_CONFIG,
  GROCERY_SECTION_CONFIG,
  HOME_LIVING_SECTION_CONFIG,
  ItemField,
  MINIMAL_SECTION_CONFIG,
  SECTION_CONFIG,
  SectionConfig,
  SectionField,
} from '../../models/home-section.model';

interface SectionForm {
  eyebrow: string;
  title: string;
  subtitle: string;
  highlight: string;
  cta_label: string;
  image_url: string;
  link_url: string;
  category_id: number | null;
  is_active: number;
}

interface ItemForm {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: string;
  image_url: string;
  style: string;
  tint: string;
  link_url: string;
  category_id: number | null;
  product_id: number | null;
  sort_order: number;
  is_active: number;
}

/**
 * How each card section uses its cards on the storefront (must match the storefront layouts):
 *  - replace: any active card replaces the automatic content (only your cards show);
 *  - fill:    your cards come first, then the automatic content fills the rest;
 *  - only:    the section shows nothing until it has a card.
 * `auto` = what shows automatically; `max` = most cards the layout shows.
 * Looked up as "<layout>:<key>", then "*:<key>". Classic covers default and marketplace.
 */
type CardMode = { mode: 'replace' | 'fill' | 'only'; auto?: string; max?: number };
const CLASSIC_LIKE = ['classic', 'default', 'marketplace'];
const CARD_MODES: Record<string, CardMode> = {
  // ── Minimal ──
  'minimal:categories': { mode: 'replace', auto: 'your first 5 categories', max: 5 },
  'minimal:featured': { mode: 'replace', auto: 'a product from the current hero slide\'s category (else your newest)' },
  'minimal:new_arrivals': { mode: 'fill', auto: 'your newest products', max: 8 },
  'minimal:most_loved': { mode: 'replace', auto: 'your best-rated products, then the biggest discounts', max: 8 },
  'minimal:deals': { mode: 'replace', auto: 'your 2nd and 3rd home banners', max: 2 },
  'minimal:brands': { mode: 'replace', auto: 'the brands found on your products', max: 12 },
  'minimal:perks': { mode: 'replace', auto: 'the 4 built-in service messages' },
  // ── Home & Living ──
  'home-living:categories': { mode: 'replace', auto: 'your first 6 categories', max: 6 },
  'home-living:new_arrivals': { mode: 'fill', auto: 'your newest products', max: 3 },
  'home-living:most_loved': { mode: 'fill', auto: 'your other products', max: 12 },
  'home-living:looks': { mode: 'replace', auto: 'your first 3 products', max: 3 },
  'home-living:decor_band': { mode: 'replace', auto: 'the sub-categories of your décor category (or 2 other categories with photos)', max: 2 },
  'home-living:gallery': { mode: 'replace', auto: 'your 5 latest products with photos', max: 5 },
  // ── Grocery ──
  'grocery:categories': { mode: 'replace', auto: 'your first 6 departments', max: 6 },
  'grocery:featured': { mode: 'replace', auto: 'a product from the current hero slide\'s category (else your newest)' },
  'grocery:new_arrivals': { mode: 'fill', auto: 'your newest products', max: 8 },
  'grocery:deals': { mode: 'only', max: 2 },
  'grocery:perks': { mode: 'replace', auto: 'the 4 built-in service cards' },
  // ── Fashion ──
  'fashion:categories': { mode: 'replace', auto: 'all your top-level categories' },
  'fashion:category_rows': { mode: 'replace', auto: 'your first 4 top-level categories', max: 6 },
  'fashion:deals': { mode: 'replace', auto: 'the built-in offer tiles', max: 3 },
  'fashion:perks': { mode: 'replace', auto: 'the 4 built-in service messages', max: 4 },
  'fashion:value': { mode: 'replace', auto: 'a row of your most discounted products' },
  'fashion:brands': { mode: 'replace', auto: 'the brands from your Brands list' },
  // ── Electro ──
  'electro:categories': { mode: 'replace', auto: 'all your top-level categories' },
  'electro:category_rows': { mode: 'replace', auto: 'your first 4 top-level categories', max: 6 },
  'electro:deals': { mode: 'replace', auto: 'the built-in promo tiles', max: 2 },
  'electro:perks': { mode: 'replace', auto: 'the 4 built-in service messages', max: 4 },
  'electro:value': { mode: 'fill', auto: 'your most discounted products', max: 10 },
  // ── Classic / Default / Marketplace ──
  'classic:categories': { mode: 'replace', auto: 'your first 8 categories', max: 8 },
  'classic:offers': { mode: 'replace', auto: 'the built-in shipping, checkout and returns strips', max: 4 },
  'classic:deals': { mode: 'replace', auto: 'the built-in sample deal cards' },
  'classic:packs': { mode: 'replace', auto: 'the built-in sample gift packs' },
  'classic:brands': { mode: 'replace', auto: 'the built-in sample brand tiles' },
  'classic:value': { mode: 'replace', auto: 'your newest products' },
  'classic:luxe': { mode: 'replace', auto: 'the built-in sample premium cards' },
  'classic:perks': { mode: 'replace', auto: 'the built-in perks row' },
  'classic:stories': { mode: 'replace', auto: 'the built-in sample story links' },
  'classic:trending': { mode: 'replace', auto: 'the built-in sample images', max: 3 },
  'classic:connect': { mode: 'replace', auto: 'the built-in sample photos' },
  // ── Every layout ──
  '*:footer': { mode: 'only' },
  '*:promo_banners': { mode: 'replace', auto: 'your home banners', max: 3 },
  '*:category_showcase': { mode: 'replace', auto: 'your top 8 categories', max: 8 },
  '*:brand_showcase': { mode: 'replace', auto: 'the brands found on your products' },
  '*:sale_banner': { mode: 'only' },
};
function cardModeFor(layout: string, key: string): CardMode | null {
  const family = CLASSIC_LIKE.includes(layout) ? 'classic' : layout;
  return CARD_MODES[`${family}:${key}`] ?? CARD_MODES[`*:${key}`] ?? null;
}

const DEFAULT_LABELS: Record<string, string> = {
  eyebrow: 'Small line',
  title: 'Title',
  subtitle: 'Subtitle',
  highlight: 'Highlight',
  cta_label: 'Button label',
  icon: 'Icon',
  tint: 'Tint colour',
  style: 'Card style',
  product_id: 'Product ID',
};

/** Website → Home Sections: copy and cards for every content block of the storefront home page. */
@Component({
  selector: 'app-home-section-list',
  standalone: false,
  templateUrl: './home-section-list.component.html',
  styleUrls: ['../banner-list/banner-list.component.css', './home-section-list.component.css'],
})
export class HomeSectionListComponent implements OnInit {
  sections: HomeSection[] = [];
  categories: Category[] = [];
  products: Product[] = [];
  loading = true;
  errorMessage = '';
  activeKey = '';

  /** The signed-in shop's storefront layout, for layout-specific field hints. */
  private layout = (() => {
    try {
      return JSON.parse(localStorage.getItem('tenant.session') || '{}')?.tenant?.layout_template || '';
    } catch {
      return '';
    }
  })();

  /** Layout-owned sections first, then shared site-wide blocks, then optional add-ons. */
  private readonly sharedSectionKeys = new Set(['announcement', 'footer', 'newsletter']);
  private readonly optionalSectionKeys = new Set([
    'sale_banner', 'promo_banners', 'deal_countdown', 'flash_sale', 'category_showcase', 'brand_showcase',
  ]);
  /** Used only when the shop has no active Home Banner (or a banner without a photo). */
  private readonly fallbackSectionKeys = new Set(['hero']);

  sectionForm: SectionForm = this.emptySectionForm();
  /** Last saved copy of sectionForm, to show "unsaved changes" */
  private savedForm = '';
  savingSection = false;
  reordering = false;

  /** Rail groups can be folded so the long section list stays short. */
  private readonly collapsedGroups: Record<string, boolean> = {
    'Optional extras': true,
    'Fallback & advanced': true,
  };
  /** Filter the section rail by name/key. */
  sectionQuery = '';

  @ViewChildren('railTab') private railTabs?: QueryList<ElementRef<HTMLButtonElement>>;

  itemDrawerOpen = false;
  editItemId: number | null = null;
  itemForm: ItemForm = this.emptyItemForm();
  savingItem = false;
  uploading: 'section' | 'item' | null = null;

  constructor(
    private service: HomeSectionsService,
    public images: BannersService,
    private categoriesService: CategoriesService,
    private productsService: ProductsService,
    private api: ApiService,
    private auth: TenantAuthService,
    private notify: NotificationService,
    private confirmService: ConfirmService,
  ) {}

  ngOnInit(): void {
    // The session can be stale after a layout switch; the API is the source of truth.
    this.api.get<{ layout_template: string }>('/settings/theme').subscribe({
      next: (res) => {
        if (res.data?.layout_template) this.layout = res.data.layout_template;
      },
      error: () => undefined,
    });
    this.load();
    this.categoriesService.getAllFlat().subscribe({
      next: (categories) => (this.categories = categories),
      error: () => (this.categories = []),
    });
    this.productsService.getAll({ limit: 500, is_active: '1' }).subscribe({
      next: (res) => (this.products = res.data),
      error: () => (this.products = []),
    });
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';
    this.service.getAll().subscribe({
      next: (sections) => {
        this.sections = sections;
        this.loading = false;
        // Prefer the first layout block; the hero lives in the separate fallback group.
        const firstLayoutKey = this.railGroups[0]?.sections[0]?.section_key;
        const key = this.activeKey && sections.some((s) => s.section_key === this.activeKey)
          ? this.activeKey
          : firstLayoutKey || sections[0]?.section_key;
        // Reloading after a card change keeps unsaved edits to the section copy
        if (!(key === this.activeKey && this.sectionDirty)) this.select(key);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.error?.message || 'Failed to load home sections.';
      },
    });
  }

  get active(): HomeSection | undefined {
    return this.sections.find((s) => s.section_key === this.activeKey);
  }

  get layoutName(): string {
    return storefrontLayoutName(this.layout);
  }

  get shopName(): string {
    return this.auth.tenant?.name || '';
  }

  /** Sidebar groups: layout-only sections, every-page copy, optional extras. */
  get railGroups(): { label: string; sections: HomeSection[] }[] {
    const all = this.sections;
    const query = this.sectionQuery.trim().toLowerCase();
    const groups = [
      {
        label: `${this.layoutName} home`,
        sections: all.filter((s) => !this.sharedSectionKeys.has(s.section_key)
          && !this.optionalSectionKeys.has(s.section_key)
          && !this.fallbackSectionKeys.has(s.section_key)),
      },
      {
        label: 'Shop-wide blocks',
        sections: all.filter((s) => this.sharedSectionKeys.has(s.section_key)),
      },
      {
        label: 'Optional extras',
        sections: all.filter((s) => this.optionalSectionKeys.has(s.section_key)),
      },
      {
        label: 'Fallback & advanced',
        sections: all.filter((s) => this.fallbackSectionKeys.has(s.section_key)),
      },
    ].filter((group) => group.sections.length > 0);
    if (!query) return groups;
    return groups
      .map((group) => ({
        ...group,
        sections: group.sections.filter((s) => `${s.name} ${s.section_key}`.toLowerCase().includes(query)),
      }))
      .filter((group) => group.sections.length > 0);
  }

  sectionNumber(section: HomeSection): number {
    return this.sections.indexOf(section) + 1;
  }

  isGroupCollapsed(label: string): boolean {
    return !this.sectionQuery.trim() && !!this.collapsedGroups[label];
  }

  toggleGroup(label: string): void {
    this.collapsedGroups[label] = !this.collapsedGroups[label];
  }

  get allGroupsCollapsed(): boolean {
    return this.railGroups.every((g) => this.isGroupCollapsed(g.label));
  }

  toggleAllGroups(): void {
    const collapse = !this.allGroupsCollapsed;
    for (const group of this.railGroups) {
      const hasActive = group.sections.some((s) => s.section_key === this.activeKey);
      this.collapsedGroups[group.label] = collapse && !hasActive;
    }
  }

  clearSectionQuery(): void {
    this.sectionQuery = '';
  }

  /** Never hide the group that owns the section currently being edited. */
  private revealGroupFor(key: string): void {
    const group = this.railGroups.find((g) => g.sections.some((s) => s.section_key === key));
    if (group) this.collapsedGroups[group.label] = false;
  }

  /** A switched-on section can still be absent from the website when it has no source content. */
  sectionEmpty(s: HomeSection): boolean {
    if (!s.is_active) return false;
    if (s.items.some((i) => i.is_active === 1)) return false;
    switch (s.section_key) {
      case 'featured':
      case 'new_arrivals':
      case 'most_loved':
      case 'looks':
        return this.products.length === 0;
      case 'gallery': {
        const picked = s.items.filter((i) => i.is_active === 1).length;
        const photos = this.products.filter((p) => !!p.image_url).length;
        return (picked || photos) < 3;
      }
      case 'categories':
        return this.categories.length === 0;
      case 'brands':
        // Classic has built-in sample brand tiles; only Minimal builds this row from product brands.
        return this.layout === 'minimal' && !this.products.some((p) => !!(p.brand || p.BrandRef?.name));
      case 'newsletter':
        return !this.auth.hasModule('newsletter');
      default:
        return false;
    }
  }

  sectionWebsiteState(s: HomeSection): 'Visible' | 'Hidden' | 'Empty · hidden' {
    if (!s.is_active) return 'Hidden';
    return this.sectionEmpty(s) ? 'Empty · hidden' : 'Visible';
  }

  sectionEmptyReason(s: HomeSection): string {
    switch (s.section_key) {
      case 'categories':
        return 'No active categories yet, so the website hides this section.';
      case 'gallery':
        return 'The gallery needs at least 3 product cards (or 3 product photos), so the website hides it for now.';
      case 'brands':
        return 'No branded products or brand cards yet, so the website hides this section.';
      case 'newsletter':
        return 'The Newsletter module is off for this shop, so the website hides this block. Turn the module on to use it.';
      default:
        return 'No products yet, so the website hides this section. Add a product or pin a card to show it.';
    }
  }

  get config(): SectionConfig {
    const base = SECTION_CONFIG[this.activeKey] ?? { icon: 'bi-grid', hint: '', fields: ['title'] };
    const byLayout: Record<string, Partial<Record<string, SectionConfig>>> = {
      fashion: FASHION_SECTION_CONFIG,
      minimal: MINIMAL_SECTION_CONFIG,
      'home-living': HOME_LIVING_SECTION_CONFIG,
      grocery: GROCERY_SECTION_CONFIG,
      classic: CLASSIC_SECTION_CONFIG,
      electro: ELECTRO_SECTION_CONFIG,
      default: CLASSIC_SECTION_CONFIG,
      marketplace: CLASSIC_SECTION_CONFIG,
    };
    const layoutConfig = byLayout[this.layout] ?? {};
    return { ...base, ...layoutConfig[this.activeKey] };
  }

  iconOf(key: string): string {
    return SECTION_CONFIG[key]?.icon ?? 'bi-grid';
  }

  /** Section copy edited but not saved yet. */
  get sectionDirty(): boolean {
    return !!this.savedForm && JSON.stringify(this.sectionForm) !== this.savedForm;
  }

  /** Cards in display order. */
  get orderedItems(): HomeSectionItem[] {
    return [...(this.active?.items ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  }

  get shownCount(): number {
    return (this.active?.items ?? []).filter((i) => i.is_active).length;
  }

  /**
   * Sections whose cards pick categories work in two modes, like Shopify's collection list:
   * no active cards = automatic list; any active card = only the picked categories. This note
   * says which mode is live so a single card hiding the rest is no surprise.
   */
  get pickNote(): { picked: boolean; label: string; text: string } | null {
    const rule = cardModeFor(this.layout, this.activeKey);
    if (!rule) return null;
    const active = this.shownCount;
    const hidden = (this.active?.items.length ?? 0) - active;
    const noun = (this.config.items?.noun || 'card').toLowerCase();
    const cards = (n: number) => `${n} ${noun}${n === 1 ? '' : 's'}`;
    const max = rule.max ? ` (up to ${rule.max} are shown)` : '';
    const an = (word: string) => (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word;
    const ignored = hidden ? ` Your ${cards(hidden)} switched off ${hidden === 1 ? 'is' : 'are'} ignored.` : '';

    if (rule.mode === 'only') {
      const what = this.activeKey === 'footer' ? 'social icons stay' : this.activeKey === 'sale_banner' ? 'perks strip under the banner stays' : 'section stays';
      return active
        ? { picked: true, label: 'Your cards', text: `Showing your ${cards(active)}${max}.` }
        : { picked: false, label: 'Nothing yet', text: `The ${what} hidden on the website until you add ${an(noun)}.${ignored}` };
    }
    if (rule.mode === 'fill') {
      return active
        ? { picked: true, label: 'Pinned first', text: `Your ${cards(active)} ${active === 1 ? 'shows' : 'show'} first, then ${rule.auto} fill the remaining places${max}.` }
        : { picked: false, label: 'Automatic', text: `Showing ${rule.auto}${max}. ${noun[0].toUpperCase() + noun.slice(1)}s you add are shown first, and the rest still fills in automatically.${ignored}` };
    }
    // replace
    return active
      ? { picked: true, label: 'Your picks only', text: `Showing only your ${cards(active)}${max}. Add more to show more, or switch off or remove all of them to go back to ${rule.auto}.` }
      : { picked: false, label: 'Automatic', text: `Showing ${rule.auto}. Adding ${an(noun)} replaces this automatic content: then only the ${noun}s you add are shown.${ignored}` };
  }

  /** Where this section sits on the website home page. */
  get siteUrl(): string {
    const anchors: Record<string, string> = { brands: '#brands', value: '#value', stories: '#community', trending: '#community' };
    return storefrontLink(environment.storefrontUrl, anchors[this.activeKey] ?? '', environment.production, environment.rootDomain);
  }

  @HostListener('window:beforeunload', ['$event'])
  warnUnsaved(event: BeforeUnloadEvent): void {
    if (this.sectionDirty) event.preventDefault();
  }

  select(key: string | undefined): void {
    if (!key) return;
    if (this.sectionDirty && key !== this.activeKey && !confirm('Discard unsaved changes to this section?')) return;
    this.activeKey = key;
    this.revealGroupFor(key);
    const s = this.active!;
    this.sectionForm = {
      eyebrow: s.eyebrow || '',
      title: s.title || '',
      subtitle: s.subtitle || '',
      highlight: s.highlight || '',
      cta_label: s.cta_label || '',
      image_url: s.image_url || '',
      link_url: s.link_url || '',
      category_id: s.category_id ?? null,
      is_active: s.is_active,
    };
    this.savedForm = JSON.stringify(this.sectionForm);
    this.scrollActiveIntoView();
  }

  /** Keep the active section visible in the independently scrolling rail. */
  private scrollActiveIntoView(): void {
    setTimeout(() => {
      const active = this.railTabs?.find((tab) => tab.nativeElement.classList.contains('active'));
      active?.nativeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  resetSection(): void {
    this.sectionForm = JSON.parse(this.savedForm);
  }

  has(field: SectionField): boolean {
    return this.config.fields.includes(field);
  }

  hasItem(field: ItemField): boolean {
    return !!this.config.items?.fields.includes(field);
  }

  label(field: string): string {
    return (this.config.fieldLabels as any)?.[field] || DEFAULT_LABELS[field] || 'Title';
  }

  itemLabel(field: ItemField): string {
    return this.config.items?.labels?.[field] || DEFAULT_LABELS[field] || 'Title';
  }

  placeholder(field: ItemField): string {
    return this.config.items?.placeholders?.[field] || '';
  }

  linkLabel(row: { link_url: string | null; category_id: number | null; product_id?: number | null }): string {
    if (row.product_id) return this.productName(row.product_id);
    if (row.category_id) return this.categories.find((c) => c.id === row.category_id)?.name || `Category #${row.category_id}`;
    return row.link_url || '—';
  }

  productName(id: number): string {
    return this.products.find((p) => p.id === Number(id))?.name || `Product #${id}`;
  }

  /** A product card's title follows the picked product until the admin types a custom name. */
  onProductPicked(id: number | null): void {
    if (!id) return;
    const current = this.itemForm.title.trim();
    const isProductName = this.products.some((p) => p.name === current);
    if (!current || isProductName) this.itemForm.title = this.productName(id).slice(0, 120);
  }

  // ── Section copy ──────────────────────────────────────────
  saveSection(): void {
    const f = this.sectionForm;
    const clean = (v: string) => v.trim() || null;
    const payload: Partial<HomeSection> = { is_active: Number(f.is_active) };
    if (this.has('eyebrow')) payload.eyebrow = clean(f.eyebrow);
    if (this.has('title')) payload.title = clean(f.title);
    if (this.has('subtitle')) payload.subtitle = clean(f.subtitle);
    if (this.has('highlight')) payload.highlight = clean(f.highlight);
    if (this.has('cta_label')) payload.cta_label = clean(f.cta_label);
    if (this.has('image_url')) payload.image_url = f.image_url || null;
    if (this.has('link')) {
      payload.category_id = f.category_id ? Number(f.category_id) : null;
      payload.link_url = f.category_id ? null : clean(f.link_url);
    }
    this.savingSection = true;
    this.service.updateSection(this.activeKey, payload).subscribe({
      next: () => {
        this.savingSection = false;
        this.savedForm = JSON.stringify(this.sectionForm);
        this.notify.success('Section saved — the website shows it on the next page load');
        this.load();
      },
      error: (err) => {
        this.savingSection = false;
        this.notify.error(err.error?.message || 'Save failed');
      },
    });
  }

  // ── Cards ─────────────────────────────────────────────────
  openAddItem(): void {
    this.editItemId = null;
    this.itemForm = { ...this.emptyItemForm(), sort_order: this.active?.items.length ?? 0 };
    this.itemDrawerOpen = true;
  }

  openEditItem(item: HomeSectionItem): void {
    this.editItemId = item.id;
    this.itemForm = {
      eyebrow: item.eyebrow || '',
      title: item.title,
      subtitle: item.subtitle || '',
      icon: item.icon || '',
      image_url: item.image_url || '',
      style: item.style || 'round',
      tint: item.tint || '',
      link_url: item.link_url || '',
      category_id: item.category_id ?? null,
      product_id: item.product_id ?? null,
      sort_order: item.sort_order,
      is_active: item.is_active,
    };
    this.itemDrawerOpen = true;
  }

  closeItemDrawer(): void {
    this.itemDrawerOpen = false;
  }

  saveItem(): void {
    const f = this.itemForm;
    if (['featured', 'most_loved', 'new_arrivals', 'looks', 'gallery'].includes(this.activeKey) && !f.product_id) {
      this.notify.warning('Choose a product');
      return;
    }
    if (['categories', 'decor_band', 'category_rows'].includes(this.activeKey) && this.hasItem('link') && !f.category_id) {
      this.notify.warning('Choose a category under Link');
      return;
    }
    if (this.activeKey === 'footer' && !f.link_url.trim()) {
      this.notify.warning('Enter the web address of the social link');
      return;
    }
    // Product and category cards use the picked name; image-only cards (trending/connect photos) get a label
    const pickedCategory = ['categories', 'decor_band', 'category_rows'].includes(this.activeKey) && f.category_id
      ? this.categories.find((c) => c.id === Number(f.category_id))?.name || ''
      : '';
    const picked = f.product_id ? this.products.find((p) => p.id === Number(f.product_id))?.name || '' : pickedCategory;
    const title = (f.title.trim() || picked || (this.hasItem('image_url') && !this.hasItem('subtitle') ? `${this.config.items?.noun} ${f.sort_order + 1}` : '')).slice(0, 120);
    if (!title) {
      this.notify.warning(`${this.itemLabel('title')} is required`);
      return;
    }
    if (this.hasItem('image_url') && !f.image_url && ['trending', 'connect'].includes(this.activeKey)) {
      this.notify.warning('Upload an image');
      return;
    }
    const clean = (v: string) => v.trim() || null;
    const payload: Partial<HomeSectionItem> = {
      title,
      sort_order: Number(f.sort_order) || 0,
      is_active: Number(f.is_active),
      eyebrow: this.hasItem('eyebrow') ? clean(f.eyebrow) : null,
      subtitle: this.hasItem('subtitle') ? clean(f.subtitle) : null,
      icon: this.hasItem('icon') ? clean(f.icon) : null,
      image_url: this.hasItem('image_url') ? f.image_url || null : null,
      style: this.hasItem('style') ? (f.style as HomeSectionItem['style']) || null : null,
      tint: this.hasItem('tint') ? clean(f.tint) : null,
      product_id: this.hasItem('product_id') && f.product_id ? Number(f.product_id) : null,
      category_id: this.hasItem('link') && this.activeKey !== 'footer' && f.category_id ? Number(f.category_id) : null,
      link_url: this.hasItem('link') && (this.activeKey === 'footer' || !f.category_id) ? clean(f.link_url) : null,
    };
    this.savingItem = true;
    const request$ = this.editItemId !== null
      ? this.service.updateItem(this.editItemId, payload)
      : this.service.createItem(this.activeKey, payload);
    request$.subscribe({
      next: () => {
        this.savingItem = false;
        this.itemDrawerOpen = false;
        this.notify.success(this.editItemId !== null ? 'Card updated' : 'Card added');
        this.load();
      },
      error: (err) => {
        this.savingItem = false;
        this.notify.error(err.error?.message || 'Save failed');
      },
    });
  }

  /** Moves a card one place up/down and renumbers the section 0, 1, 2… */
  moveItem(item: HomeSectionItem, step: -1 | 1): void {
    const list = this.orderedItems;
    const from = list.findIndex((i) => i.id === item.id);
    const to = from + step;
    if (to < 0 || to >= list.length || this.reordering) return;
    [list[from], list[to]] = [list[to], list[from]];
    const changes = list
      .map((i, index) => ({ i, index }))
      .filter(({ i, index }) => i.sort_order !== index)
      .map(({ i, index }) => this.service.updateItem(i.id, { sort_order: index }));
    if (!changes.length) return;
    this.reordering = true;
    forkJoin(changes).subscribe({
      next: () => {
        this.reordering = false;
        this.load();
      },
      error: (err) => {
        this.reordering = false;
        this.notify.error(err.error?.message || 'Could not reorder');
        this.load();
      },
    });
  }

  toggleItem(item: HomeSectionItem): void {
    this.service.updateItem(item.id, { is_active: item.is_active ? 0 : 1 }).subscribe({
      next: () => this.load(),
      error: (err) => this.notify.error(err.error?.message || 'Update failed'),
    });
  }

  async confirmDeleteItem(item: HomeSectionItem): Promise<void> {
    const ok = await this.confirmService.show({
      title: 'Delete card',
      message: `Delete "${item.title}" from ${this.active?.name}?`,
      confirmLabel: 'Delete',
    });
    if (!ok) return;
    this.service.removeItem(item.id).subscribe({
      next: () => {
        this.notify.success('Card deleted');
        this.load();
      },
      error: (err) => this.notify.error(err.error?.message || 'Delete failed'),
    });
  }

  // ── Images ────────────────────────────────────────────────
  onImageSelected(event: Event, target: 'section' | 'item'): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.notify.warning('Image must be 5 MB or smaller');
      return;
    }
    this.uploading = target;
    this.service.uploadImage(file).subscribe({
      next: (url) => {
        this.uploading = null;
        if (target === 'section') this.sectionForm.image_url = url;
        else this.itemForm.image_url = url;
      },
      error: (err) => {
        this.uploading = null;
        this.notify.error(err.error?.message || 'Image upload failed');
      },
    });
  }

  private emptySectionForm(): SectionForm {
    return { eyebrow: '', title: '', subtitle: '', highlight: '', cta_label: '', image_url: '', link_url: '', category_id: null, is_active: 1 };
  }

  private emptyItemForm(): ItemForm {
    return {
      eyebrow: '', title: '', subtitle: '', icon: '', image_url: '', style: 'round', tint: '',
      link_url: '', category_id: null, product_id: null, sort_order: 0, is_active: 1,
    };
  }
}
