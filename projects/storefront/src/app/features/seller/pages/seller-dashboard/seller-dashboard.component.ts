import { Component, OnInit } from '@angular/core';
import { SellerService } from '../../../../core/services/seller.service';
import { SellerUiService } from '../../seller-ui.service';

interface Kpi {
  label: string;
  value: string;
  icon: string;
  note?: string;
}

@Component({
  standalone: false,
  selector: 'app-seller-dashboard',
  templateUrl: './seller-dashboard.component.html',
  styleUrls: ['../seller.shared.scss', './seller-dashboard.component.scss'],
})
export class SellerDashboardComponent implements OnInit {
  data: any = null;
  kpis: Kpi[] = [];
  loading = true;
  error = '';

  constructor(public seller: SellerService, readonly ui: SellerUiService) {}

  get greeting(): string {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  }

  ngOnInit(): void {
    this.seller.get<any>('/seller/dashboard').subscribe({
      next: (res) => {
        this.data = res.data;
        this.kpis = this.buildKpis(res.data);
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Could not load your dashboard';
        this.loading = false;
      },
    });
  }

  private buildKpis(d: any): Kpi[] {
    const fmt = new Intl.NumberFormat(undefined, { style: 'currency', currency: this.ui.currency, maximumFractionDigits: 2 });
    const money = (v: number) => fmt.format(Number(v) || 0);
    return [
      { label: 'Gross sales', value: money(d.sales.gross), icon: 'bi-graph-up-arrow' },
      { label: 'Your earnings', value: money(d.sales.earnings), icon: 'bi-wallet2' },
      { label: 'Commission', value: money(d.sales.commission), icon: 'bi-percent', note: d.commission_rate != null ? `Your rate: ${d.commission_rate}% per item sold` : undefined },
      { label: 'Orders', value: String(d.sales.orders), icon: 'bi-bag-check', note: `${d.sales.units} units sold` },
      { label: 'Live products', value: `${d.products.active} / ${d.products.total}`, icon: 'bi-box-seam' },
    ];
  }
}
