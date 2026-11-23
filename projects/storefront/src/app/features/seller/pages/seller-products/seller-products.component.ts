import { Component, OnInit } from '@angular/core';
import { map } from 'rxjs/operators';
import { SellerService } from '../../../../core/services/seller.service';
import { ShopContextService } from '../../../../core/services/shop-context.service';
import { StorefrontApiService } from '../../../../core/services/storefront-api.service';
import { SellerUiService } from '../../seller-ui.service';
import { StoreBrand, StoreCategory } from '../../../../core/models/storefront.model';
import { resolveImageUrl } from '../../../../core/utils/image.util';

interface ProductForm {
  name: string;
  sku: string;
  category_id: number | null;
  brand_id: number | null;
  selling_price: number | null;
  mrp: number | null;
  tax_rate: number;
  tax_included: number;
  unit_value: string;
  hsn_code: string;
  description: string;
  image_url: string;
  is_active: number;
}

const emptyForm = (): ProductForm => ({
  name: '', sku: '', category_id: null, brand_id: null, selling_price: null, mrp: null,
  tax_rate: 18, tax_included: 1, unit_value: '', hsn_code: '', description: '', image_url: '', is_active: 1,
});

@Component({
  standalone: false,
  selector: 'app-seller-products',
  templateUrl: './seller-products.component.html',
  styleUrls: ['../seller.shared.scss', './seller-products.component.scss'],
})
export class SellerProductsComponent implements OnInit {
  products: any[] = [];
  categories: StoreCategory[] = [];
  brands: StoreBrand[] = [];
  loading = true;
  page = 1;
  totalPages = 1;
  search = '';
  total = 0;
  status: '' | 1 | 0 = '';
  readonly statusFilters: { label: string; value: '' | 1 | 0 }[] = [
    { label: 'All', value: '' },
    { label: 'Live', value: 1 },
    { label: 'Hidden', value: 0 },
  ];

  editing: number | 'new' | null = null;
  form: ProductForm = emptyForm();
  saving = false;
  uploading = false;
  stockDraft: Record<number, number> = {};

  readonly resolveImageUrl = resolveImageUrl;

  constructor(
    private seller: SellerService,
    private shop: ShopContextService,
    private api: StorefrontApiService,
    readonly ui: SellerUiService,
  ) {}

  ngOnInit(): void {
    this.shop.allCategories().subscribe({ next: (c) => (this.categories = c), error: () => undefined });
    this.api.brands(this.shop.slug).subscribe({ next: (b) => (this.brands = b), error: () => undefined });
    this.load(1);
  }

  load(page = this.page): void {
    this.page = page;
    this.loading = true;
    this.seller.get<any>('/seller/products', { page, limit: 20, search: this.search, is_active: this.status }).subscribe({
      next: (res) => {
        this.products = res.data;
        this.totalPages = res.total_pages || 1;
        this.total = res.total ?? res.data.length;
        this.stockDraft = Object.fromEntries(res.data.map((p: any) => [p.id, p.stock]));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.ui.error(err.error?.message || 'Could not load products');
      },
    });
  }

  setStatus(value: '' | 1 | 0): void {
    this.status = value;
    this.load(1);
  }

  startNew(): void {
    this.editing = 'new';
    this.form = emptyForm();
  }

  startEdit(p: any): void {
    this.editing = p.id;
    this.form = {
      name: p.name, sku: p.sku, category_id: p.category_id, brand_id: p.brand_id,
      selling_price: Number(p.selling_price), mrp: p.mrp != null ? Number(p.mrp) : null,
      tax_rate: Number(p.tax_rate), tax_included: p.tax_included, unit_value: p.unit_value || '',
      hsn_code: p.hsn_code || '', description: p.description || '', image_url: p.image_url || '', is_active: p.is_active,
    };
  }

  cancel(): void {
    this.editing = null;
  }

  onImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.ui.error('Image must be 5 MB or smaller');
      return;
    }
    const data = new FormData();
    data.append('image', file);
    this.uploading = true;
    this.seller.post<any>('/seller/products/upload-image', data).pipe(map((r) => r.data.url)).subscribe({
      next: (url) => {
        this.form.image_url = url;
        this.uploading = false;
      },
      error: (err) => {
        this.uploading = false;
        this.ui.error(err.error?.message || 'Upload failed');
      },
    });
  }

  save(): void {
    const f = this.form;
    if (!f.name.trim() || !f.sku.trim() || !f.selling_price) {
      this.ui.error('Name, SKU and selling price are required');
      return;
    }
    if (f.mrp !== null && f.mrp < f.selling_price) {
      this.ui.error('MRP cannot be lower than the selling price');
      return;
    }
    const payload = {
      ...f,
      name: f.name.trim(),
      sku: f.sku.trim().toUpperCase(),
      description: f.description.trim() || null,
      unit_value: f.unit_value.trim() || null,
      hsn_code: f.hsn_code.trim() || null,
      image_url: f.image_url || null,
    };
    this.saving = true;
    const req$ = this.editing === 'new'
      ? this.seller.post<any>('/seller/products', payload)
      : this.seller.put<any>(`/seller/products/${this.editing}`, payload);
    req$.subscribe({
      next: () => {
        this.saving = false;
        this.ui.success(this.editing === 'new' ? 'Product added' : 'Product updated');
        this.editing = null;
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.ui.error(err.error?.message || 'Save failed');
      },
    });
  }

  saveStock(p: any): void {
    const qty = Number(this.stockDraft[p.id]);
    if (!Number.isInteger(qty) || qty < 0) {
      this.ui.error('Stock must be a whole number, 0 or more');
      return;
    }
    this.seller.put<any>(`/seller/products/${p.id}/stock`, { quantity: qty }).subscribe({
      next: () => {
        p.stock = qty;
        this.ui.success(`Stock for ${p.name} set to ${qty}`);
      },
      error: (err) => this.ui.error(err.error?.message || 'Could not update stock'),
    });
  }

  toggleActive(p: any): void {
    const req$ = p.is_active
      ? this.seller.delete<any>(`/seller/products/${p.id}`)
      : this.seller.put<any>(`/seller/products/${p.id}`, { is_active: 1 });
    req$.subscribe({
      next: () => {
        p.is_active = p.is_active ? 0 : 1;
        this.ui.success(p.is_active ? 'Product is live' : 'Product hidden from the shop');
      },
      error: (err) => this.ui.error(err.error?.message || 'Update failed'),
    });
  }
}
