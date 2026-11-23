import { Component, OnInit } from '@angular/core';
import { SellerService } from '../../../../core/services/seller.service';
import { SellerUiService } from '../../seller-ui.service';

@Component({
  standalone: false,
  selector: 'app-seller-payouts',
  templateUrl: './seller-payouts.component.html',
  styleUrl: '../seller.shared.scss',
})
export class SellerPayoutsComponent implements OnInit {
  payouts: any[] = [];
  loading = true;
  error = '';

  constructor(private seller: SellerService, readonly ui: SellerUiService) {}

  ngOnInit(): void {
    this.seller.get<any>('/seller/payouts').subscribe({
      next: (res) => {
        this.payouts = res.data;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Could not load payouts';
        this.loading = false;
      },
    });
  }
}
