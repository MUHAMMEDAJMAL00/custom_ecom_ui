import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SellerProfile, SellerService } from '../../../../core/services/seller.service';
import { SellerUiService } from '../../seller-ui.service';

/** Contact and payout details the seller may change; business identity changes go through the shop. */
@Component({
  standalone: false,
  selector: 'app-seller-profile',
  templateUrl: './seller-profile.component.html',
  styleUrl: '../seller.shared.scss',
})
export class SellerProfileComponent implements OnInit {
  profile: SellerProfile | null = null;
  form = { phone: '', address: '', city: '', state: '', postal_code: '', bank_account_name: '', bank_account_number: '', bank_ifsc: '', upi_id: '' };
  pw = { current_password: '', new_password: '', confirm_password: '' };
  /** Needed only when bank/UPI details change */
  payoutPassword = '';
  saving = false;
  changingPw = false;
  loadError = false;

  private readonly payoutFields = ['bank_account_name', 'bank_account_number', 'bank_ifsc', 'upi_id'] as const;

  constructor(private seller: SellerService, readonly ui: SellerUiService, private router: Router) {}

  ngOnInit(): void {
    this.seller.refreshProfile().subscribe({
      next: (p) => this.fill(p),
      error: (err) => {
        this.loadError = true;
        if (err.status === 401 || err.status === 403) {
          this.ui.error(err.error?.message || 'Your seller session has ended. Please sign in again.');
          this.seller.logout();
          this.router.navigate(['/seller/login']);
        } else {
          this.ui.error('Could not load your profile. Please try again.');
        }
      },
    });
  }

  /** Bank/UPI change the seller asked for, still waiting for admin approval */
  get pendingPayout(): any {
    return (this.profile as any)?.pending_payout_details || null;
  }

  /** Bank or UPI details differ from the saved profile. */
  get payoutChanged(): boolean {
    return !!this.profile && this.payoutFields.some((k) => (this.form[k].trim() || null) !== ((this.profile as any)[k] || null));
  }

  private fill(p: SellerProfile): void {
    this.profile = p;
    for (const key of Object.keys(this.form) as (keyof typeof this.form)[]) {
      this.form[key] = (p as any)[key] || '';
    }
  }

  save(): void {
    const payload = Object.fromEntries(Object.entries(this.form).map(([k, v]) => [k, v.trim() || null]));
    if (!payload['phone']) {
      this.ui.error('Mobile number is required');
      return;
    }
    if (this.payoutChanged) {
      if (!this.payoutPassword) {
        this.ui.error('Enter your current password to change bank or UPI details');
        return;
      }
      payload['current_password'] = this.payoutPassword;
    }
    this.saving = true;
    this.seller.patch<any>('/seller-auth/me', payload).subscribe({
      next: (res) => {
        this.saving = false;
        this.payoutPassword = '';
        this.seller.setProfile(res.data);
        this.fill(res.data);
        this.ui.success(res.data?.pending_payout_details ? `Saved. New payout details will be used once ${this.ui.shopName} approves them.` : 'Profile updated');
      },
      error: (err) => {
        this.saving = false;
        this.ui.error(err.error?.message || 'Update failed');
      },
    });
  }

  changePassword(): void {
    if (this.pw.new_password.length < 8) {
      this.ui.error('New password must be at least 8 characters');
      return;
    }
    if (this.pw.new_password !== this.pw.confirm_password) {
      this.ui.error('Passwords do not match');
      return;
    }
    this.changingPw = true;
    this.seller.post<any>('/seller-auth/change-password', this.pw).subscribe({
      next: (res) => {
        this.seller.replaceToken(res?.token);
        this.changingPw = false;
        this.pw = { current_password: '', new_password: '', confirm_password: '' };
        this.ui.success('Password changed. Other devices have been signed out.');
      },
      error: (err) => {
        this.changingPw = false;
        this.ui.error(err.error?.message || 'Could not change password');
      },
    });
  }
}
