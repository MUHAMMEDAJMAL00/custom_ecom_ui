import { Component, OnInit } from '@angular/core';
import { NotificationService } from '../../../../core/services/notification.service';
import { ApiService } from '../../../../core/services/api.service';
import { TenantAuthService } from '../../../../../core/services/tenant-auth.service';
import { SettingsService } from '../../services/settings.service';

@Component({
  selector: 'app-settings-list',
  standalone: false,
  templateUrl: './settings-list.component.html',
  styleUrl: './settings-list.component.css',
})
export class SettingsListComponent implements OnInit {
  configRows = [
    { key: 'company_name', type: 'string', label: 'Company Name', hint: 'Your business display name' },
    { key: 'company_phone', type: 'string', label: 'Company Phone', hint: 'Contact phone number' },
    { key: 'company_email', type: 'string', label: 'Company Email', hint: 'Business email address' },
    { key: 'company_address', type: 'text', label: 'Address', hint: 'Full business address' },
    { key: 'currency_symbol', type: 'string', label: 'Currency Symbol', hint: 'Symbol shown on receipts and invoices' },
  ];
  invoiceRows = [
    { key: 'invoice_prefix', type: 'string', label: 'Invoice Prefix', hint: 'Prepended to invoice numbers (e.g. INV-)' },
    { key: 'receipt_header', type: 'text', label: 'Receipt Header Text', hint: 'Printed at the top of each receipt' },
    { key: 'receipt_footer', type: 'text', label: 'Receipt Footer Text', hint: 'Printed at the bottom of each receipt' },
  ];
  taxRows = [
    { key: 'tax_rate', type: 'number', label: 'Default Tax Rate (%)', hint: 'Applied to sales unless overridden per product' },
    { key: 'loyalty_earn_rate', type: 'number', label: 'Points per ₹ Spent', hint: 'Loyalty points earned per rupee on each sale' },
    { key: 'loyalty_redeem_rate', type: 'number', label: 'Points per ₹ Redeemed', hint: 'How many points equal ₹1 when redeeming' },
    { key: 'loyalty_expiry_days', type: 'number', label: 'Points Expiry (days)', hint: 'Days before loyalty points expire; 0 = never expire' },
  ];
  inventoryRows = [
    { key: 'low_stock_threshold', type: 'number', label: 'Default Low Stock Alert Qty', hint: 'Products below this quantity trigger a low-stock alert' },
  ];

  values: Record<string, string> = {};
  saving: Record<string, boolean> = {};
  savedText: Record<string, string> = {};

  checkout: { min_order_value: number; flat_shipping_fee: number; flat_shipping_cost: number; free_shipping_above: number | null } = {
    min_order_value: 0,
    flat_shipping_fee: 0,
    flat_shipping_cost: 0,
    free_shipping_above: null,
  };
  checkoutSaving = false;
  checkoutSaved = '';

  business = {
    name: '', legal_name: '', gstin: '', email: '', phone: '',
    currency: 'INR', timezone: 'Asia/Kolkata', locale: 'en-IN',
    logo_url: '', favicon_url: '', address: '',
  };
  businessSaving = false;
  businessSaved = '';
  imageUploading = '';

  constructor(private service: SettingsService, private notify: NotificationService, private api: ApiService, private tenantAuth: TenantAuthService) {}

  ngOnInit(): void {
    this.load();
    this.loadCheckout();
    this.loadBusiness();
  }

  loadBusiness(): void {
    this.service.getSection<any>('business').subscribe({
      next: (data) => {
        this.business = {
          name: data?.name || '',
          legal_name: data?.legal_name || '',
          gstin: data?.gstin || '',
          email: data?.email || '',
          phone: data?.phone || '',
          currency: data?.currency || 'INR',
          timezone: data?.timezone || 'Asia/Kolkata',
          locale: data?.locale || 'en-IN',
          logo_url: data?.logo_url || '',
          favicon_url: data?.favicon_url || '',
          address: data?.address || '',
        };
      },
      error: () => {},
    });
  }

  saveBusiness(): void {
    if (!this.business.name.trim()) {
      this.notify.warning('Shop name is required');
      return;
    }
    this.businessSaving = true;
    this.service.saveSection('business', {
      ...this.business,
      name: this.business.name.trim(),
      email: this.business.email.trim(),
      gstin: this.business.gstin.trim().toUpperCase(),
    }).subscribe({
      next: () => {
        this.businessSaving = false;
        this.businessSaved = 'Saved!';
        this.notify.success('Business profile saved');
        setTimeout(() => { this.businessSaved = ''; }, 1200);
        const slug = this.tenantAuth.tenant?.slug;
        if (slug) this.tenantAuth.me(slug).subscribe({ error: () => {} });
      },
      error: (err: any) => {
        this.businessSaving = false;
        this.notify.error(err.error?.message || 'Failed to save business profile');
      },
    });
  }

  loadCheckout(): void {
    this.service.getSection('checkout').subscribe({
      next: (data: any) => {
        this.checkout = {
          min_order_value: Number(data?.min_order_value || 0),
          flat_shipping_fee: Number(data?.flat_shipping_fee || 0),
          flat_shipping_cost: Number(data?.flat_shipping_cost || 0),
          free_shipping_above: data?.free_shipping_above == null ? null : Number(data.free_shipping_above),
        };
      },
      error: () => {},
    });
  }

  saveCheckout(): void {
    this.checkoutSaving = true;
    this.service.saveSection('checkout', {
      min_order_value: Number(this.checkout.min_order_value) || 0,
      flat_shipping_fee: Number(this.checkout.flat_shipping_fee) || 0,
      flat_shipping_cost: Number(this.checkout.flat_shipping_cost) || 0,
      free_shipping_above: this.checkout.free_shipping_above === null || this.checkout.free_shipping_above === undefined || String(this.checkout.free_shipping_above) === ''
        ? null
        : Number(this.checkout.free_shipping_above) || 0,
    }).subscribe({
      next: (res: any) => {
        this.checkoutSaving = false;
        this.checkoutSaved = 'Saved!';
        this.notify.success('Checkout & shipping settings saved');
        setTimeout(() => { this.checkoutSaved = ''; }, 1200);
      },
      error: (err: any) => {
        this.checkoutSaving = false;
        this.notify.error(err.error?.message || 'Failed to save checkout settings');
      },
    });
  }

  uploadBusinessImage(event: Event, field: 'logo_url' | 'favicon_url'): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.imageUploading = field;
    const form = new FormData();
    form.append('image', file);
    this.api.upload<{ url: string }>('/settings/business/image', form).subscribe({
      next: (res) => {
        this.business[field] = res.data.url;
        this.imageUploading = '';
        this.notify.success(field === 'logo_url' ? 'Logo uploaded. Save the profile to apply it.' : 'Favicon uploaded. Save the profile to apply it.');
        input.value = '';
      },
      error: (err: any) => {
        this.imageUploading = '';
        this.notify.error(err.error?.message || 'Upload failed');
        input.value = '';
      },
    });
  }

  load(): void {
    this.service.getAll().subscribe({
      next: (data: any) => {
        if (Array.isArray(data)) {
          data.forEach((item: any) => {
            const k = item.config_key || item.key;
            if (k) this.values[k] = item.config_value ?? item.value ?? '';
          });
        } else if (typeof data === 'object') {
          Object.keys(data).forEach((k) => { this.values[k] = data[k]; });
        }
      },
      error: (err: any) => this.notify.error('Failed to load settings'),
    });
  }

  saveRow(key: string, dataType: string): void {
    this.saving[key] = true;
    const rawVal = this.values[key] || '';
    const configValue = dataType === 'number' ? String(parseFloat(rawVal) || 0) : rawVal.trim();
    this.service.set({ config_key: key, config_value: configValue, data_type: dataType }).subscribe({
      next: (res: any) => {
        this.saving[key] = false;
        this.savedText[key] = 'Saved!';
        this.notify.success('Saved: ' + this.keyLabel(key));
        setTimeout(() => { this.savedText[key] = ''; }, 1200);
      },
      error: (err: any) => { this.saving[key] = false; this.notify.error('Failed to save ' + this.keyLabel(key)); },
    });
  }

  keyLabel(key: string): string {
    const map: Record<string, string> = {
      company_name: 'Company Name', company_phone: 'Company Phone', company_email: 'Company Email',
      company_address: 'Address', currency_symbol: 'Currency Symbol', invoice_prefix: 'Invoice Prefix',
      receipt_header: 'Receipt Header', receipt_footer: 'Receipt Footer', tax_rate: 'Tax Rate',
      loyalty_earn_rate: 'Earn Rate', loyalty_redeem_rate: 'Redeem Rate',
      loyalty_expiry_days: 'Points Expiry', low_stock_threshold: 'Low Stock Threshold',
    };
    return map[key] || key;
  }
}
