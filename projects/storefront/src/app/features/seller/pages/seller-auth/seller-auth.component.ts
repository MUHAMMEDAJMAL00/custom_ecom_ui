import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SellerService } from '../../../../core/services/seller.service';
import { SellerUiService } from '../../seller-ui.service';

/** Seller sign-in and registration (route data `mode`). */
@Component({
  standalone: false,
  selector: 'app-seller-auth',
  templateUrl: './seller-auth.component.html',
  styleUrl: '../seller.shared.scss',
})
export class SellerAuthComponent implements OnInit {
  mode: 'login' | 'register' = 'login';
  loading = false;
  submitted = false;
  submittedMessage = '';
  errors: string[] = [];

  email = '';
  password = '';

  form = {
    business_name: '',
    owner_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    gst_number: '',
    pan_number: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: '',
    upi_id: '',
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private seller: SellerService,
    readonly ui: SellerUiService,
  ) {}

  ngOnInit(): void {
    this.mode = this.route.snapshot.data['mode'] === 'register' ? 'register' : 'login';
    if (this.mode === 'login' && this.seller.isLoggedIn) this.router.navigate(['/seller']);
  }

  login(): void {
    if (!this.email || !this.password) {
      this.ui.error('Enter your email and password');
      return;
    }
    this.loading = true;
    this.seller.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/seller']);
      },
      error: (err) => {
        this.loading = false;
        this.ui.error(err.error?.message || 'Sign in failed');
      },
    });
  }

  register(): void {
    this.errors = [];
    const f = this.form;
    if (!f.business_name.trim() || !f.owner_name.trim() || !f.email.trim() || !f.phone.trim()) {
      this.errors.push('Business name, owner name, email and phone are required.');
    }
    if (f.password.length < 8) this.errors.push('Password must be at least 8 characters.');
    if (f.password !== f.confirm_password) this.errors.push('Passwords do not match.');
    if (this.errors.length) return;

    // Send only filled-in optional fields
    const payload = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim ? v.trim() : v]).filter(([, v]) => v !== ''));
    this.loading = true;
    this.seller.register(payload).subscribe({
      next: (res) => {
        this.loading = false;
        this.submitted = true;
        this.submittedMessage = res.message;
      },
      error: (err) => {
        this.loading = false;
        this.errors = [err.error?.message || 'Registration failed'];
      },
    });
  }
}
