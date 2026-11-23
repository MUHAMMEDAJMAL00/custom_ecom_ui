import { Component, OnInit } from '@angular/core';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { StoreBrand } from '../../core/models/storefront.model';
import { ShopContextService } from '../../core/services/shop-context.service';
import { StorefrontApiService } from '../../core/services/storefront-api.service';
import { resolveImageUrl } from '../../core/utils/image.util';

/** All brands of the shop: /catalog/brands. A clean text label index. */
@Component({
  selector: 'app-brands-page',
  standalone: false,
  template: `
    <app-shop-shell>
      <div class="ms-container page">
        <nav class="crumbs"><a routerLink="/">Home</a><span>›</span><span>Labels</span></nav>

        <header class="head">
          <div class="head__copy">
            <h1>Shop by label</h1>
            <p>Discover the labels we carry, chosen for their craft and character.</p>
            @if (!loading && brands.length) {
              <small>{{ brands.length }} {{ brands.length === 1 ? 'label' : 'labels' }}</small>
            }
          </div>
          @if (brands.length) {
            <label class="search">
              <i class="bi bi-search"></i>
              <input type="search" placeholder="Search labels" [value]="query" (input)="onSearch($any($event.target).value)" />
            </label>
          }
        </header>

        @if (loading) {
          <p class="muted">Loading labels…</p>
        } @else if (!brands.length) {
          <div class="empty">
            <i class="bi bi-tags"></i>
            <h2>No labels yet</h2>
            <a class="ms-pill" routerLink="/catalog">Browse all products</a>
          </div>
        } @else if (!visible.length) {
          <p class="muted">No labels match “{{ query }}”.</p>
        } @else {
          <div class="label-index">
            @for (b of visible; track b.id) {
              <a class="label-row" [title]="b.name" [routerLink]="['/catalog', 'brand', b.slug]">
                <span class="label-row__name">
                  {{ b.name }}
                  @if (topIds.has(b.id)) {
                    <i class="bi bi-star-fill" title="Top label"></i>
                  }
                </span>
                <span class="label-row__meta">
                  <small>{{ b.product_count }} {{ b.product_count === 1 ? 'product' : 'products' }}</small>
                  <i class="bi bi-arrow-up-right"></i>
                </span>
              </a>
            }
          </div>
        }
      </div>
    </app-shop-shell>
  `,
  styles: [`
    .ms-container { width: var(--page-width); margin: 0 auto; }
    a { color: inherit; text-decoration: none; }
    .muted { color: var(--text-muted); }

    .page { padding: 16px 0 56px; }
    .crumbs { display: flex; gap: 6px; font-size: 0.76rem; color: var(--text-muted); }
    .crumbs a:hover { color: var(--brand-primary); }

    .head {
      display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 20px;
      padding: 14px 0 22px; margin-bottom: 18px;
    }
    .head__copy h1 {
      margin: 0; font-size: clamp(1.55rem, 3vw, 2.2rem); font-weight: 700;
      letter-spacing: -0.02em; color: var(--brand-dark);
    }
    .head__copy p { margin: 7px 0 0; max-width: 480px; font-size: 0.86rem; color: var(--text-muted); }
    .head__copy small { display: block; margin-top: 8px; font-size: 0.74rem; color: var(--text-muted); }

    .search {
      display: flex; align-items: center; gap: 8px; width: min(300px, 100%); height: 38px; padding: 0 14px;
      background: var(--bg-card); border: 1px solid var(--border); border-radius: 999px;
      transition: border-color var(--transition), box-shadow var(--transition);
    }
    .search:focus-within { border-color: var(--brand-primary); box-shadow: 0 0 0 3px var(--brand-soft); }
    .search i { color: var(--text-muted); font-size: 0.8rem; }
    .search input { flex: 1; min-width: 0; font: inherit; font-size: 0.84rem; color: var(--text-primary); background: none; border: 0; outline: 0; }

    .label-index {
      display: grid; grid-template-columns: 1fr 1fr; column-gap: 48px;
      border-top: 1px solid var(--border-light);
    }
    .label-row {
      display: flex; align-items: center; justify-content: space-between; gap: 18px;
      padding: 17px 2px; border-bottom: 1px solid var(--border-light);
      transition: color 0.2s ease;
    }
    .label-row__name {
      display: flex; align-items: center; gap: 8px; min-width: 0;
      overflow: hidden; font-size: 0.94rem; font-weight: 600; letter-spacing: 0.08em;
      text-transform: uppercase; color: var(--text-primary);
      text-overflow: ellipsis; white-space: nowrap; transition: color 0.2s ease;
    }
    .label-row__name i { flex-shrink: 0; font-size: 0.58rem; color: #c39a3c; }
    .label-row:hover .label-row__name { color: var(--brand-primary); }

    .label-row__meta { display: inline-flex; align-items: center; gap: 12px; flex-shrink: 0; }
    .label-row__meta small { font-size: 0.72rem; color: var(--text-muted); white-space: nowrap; }
    .label-row__meta > i { font-size: 0.76rem; color: var(--text-muted); transition: color 0.2s ease, transform 0.2s ease; }
    .label-row:hover .label-row__meta > i { color: var(--brand-primary); transform: translate(2px, -2px); }

    .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 56px 16px; text-align: center; }
    .empty i { font-size: 2.2rem; color: var(--brand-primary); }
    .ms-pill { padding: 10px 22px; font-size: 0.85rem; color: #fff; background: var(--brand-gradient); border-radius: var(--btn-radius, var(--radius-full)); }

    @media (max-width: 760px) {
      .label-index { grid-template-columns: 1fr; }
      .label-row { padding: 14px 2px; }
      .label-row__name { font-size: 0.86rem; }
    }
    @media (max-width: 520px) {
      .head { align-items: flex-start; }
      .search { width: 100%; }
      .label-row__meta small { display: none; }
    }
  `],
})
export class BrandsPageComponent implements OnInit {
  brands: StoreBrand[] = [];
  visible: StoreBrand[] = [];
  topIds = new Set<number>();
  query = '';
  loading = true;

  constructor(
    private api: StorefrontApiService,
    private shop: ShopContextService,
  ) {}

  ngOnInit(): void {
    this.api
      .brands(this.shop.slug)
      .pipe(catchError(() => of([] as StoreBrand[])))
      .subscribe((brands) => {
        this.brands = [...brands].sort((a, b) => a.name.localeCompare(b.name));
        this.visible = this.brands;
        this.topIds = new Set(
          brands
            .filter((b) => b.product_count > 0)
            .sort((a, b) => b.product_count - a.product_count)
            .slice(0, 3)
            .map((b) => b.id),
        );
        this.loading = false;
      });
  }

  onSearch(value: string): void {
    this.query = value.trim();
    const q = this.query.toLowerCase();
    this.visible = q ? this.brands.filter((b) => b.name.toLowerCase().includes(q)) : this.brands;
  }

  logo(b: StoreBrand): string {
    return resolveImageUrl(b.logo_url);
  }

  initials(b: StoreBrand): string {
    return b.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }
}
