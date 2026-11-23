import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SellerService } from '../../../../core/services/seller.service';
import { SellerUiService } from '../../seller-ui.service';

/** Seller Centre shell: header, tab navigation and the active tab. */
@Component({
  standalone: false,
  selector: 'app-seller-portal',
  templateUrl: './seller-portal.component.html',
  styleUrl: '../seller.shared.scss',
})
export class SellerPortalComponent implements OnInit {
  readonly tabs = [
    { path: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
    { path: 'products', label: 'Products', icon: 'bi-box-seam' },
    { path: 'orders', label: 'Orders', icon: 'bi-bag-check' },
    { path: 'payouts', label: 'Payouts', icon: 'bi-wallet2' },
    { path: 'profile', label: 'Profile', icon: 'bi-person' },
  ];

  constructor(public seller: SellerService, private router: Router, private ui: SellerUiService) {}

  get initials(): string {
    const name = this.seller.profile?.business_name?.trim() || 'S';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }

  ngOnInit(): void {
    // Re-check the session: a suspended or deleted seller is signed out
    this.seller.refreshProfile().subscribe({
      error: (err) => {
        if (err.status === 401 || err.status === 403) {
          this.ui.error(err.error?.message || 'Your seller session has ended. Please sign in again.');
          this.logout();
        }
      },
    });
  }

  logout(): void {
    this.seller.logout();
    this.router.navigate(['/seller/login']);
  }
}
