import { Component, OnInit } from '@angular/core';
import { SellerService } from '../../../../core/services/seller.service';
import { SellerUiService } from '../../seller-ui.service';

@Component({
  standalone: false,
  selector: 'app-seller-orders',
  templateUrl: './seller-orders.component.html',
  styleUrl: '../seller.shared.scss',
})
export class SellerOrdersComponent implements OnInit {
  lines: any[] = [];
  loading = true;
  page = 1;
  totalPages = 1;
  status = '';
  readonly statuses = ['', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'];

  constructor(private seller: SellerService, readonly ui: SellerUiService) {}

  ngOnInit(): void {
    this.load(1);
  }

  load(page = this.page): void {
    this.page = page;
    this.loading = true;
    this.seller.get<any>('/seller/orders', { page, limit: 20, status: this.status }).subscribe({
      next: (res) => {
        this.lines = res.data;
        this.totalPages = res.total_pages || 1;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.ui.error(err.error?.message || 'Could not load orders');
      },
    });
  }
}
