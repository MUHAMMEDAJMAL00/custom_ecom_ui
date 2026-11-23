import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TenantAuthService } from '../../../core/services/tenant-auth.service';
import { TokenStorageService } from '../../../core/services/token-storage.service';

@Component({
  selector: 'app-accept-invite',
  standalone: false,
  templateUrl: './accept-invite.component.html',
  styleUrls: ['../tenant-login/tenant-login.component.scss'],
})
export class AcceptInviteComponent implements OnInit {
  readonly form: FormGroup<{
    new_password: FormControl<string>;
    confirm_password: FormControl<string>;
  }>;

  slug = '';
  token = '';
  submitting = false;
  errorMessage = '';
  showPassword = false;

  constructor(
    private fb: NonNullableFormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private auth: TenantAuthService,
    private storage: TokenStorageService,
  ) {
    this.form = this.fb.group({
      new_password: ['', [Validators.required, Validators.minLength(8)]],
      confirm_password: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug')
      || this.route.snapshot.queryParamMap.get('tenant')
      || this.storage.tenantSlug
      || '';
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    if (!this.token) this.errorMessage = 'This invite link is missing its token. Ask the platform admin to resend it.';
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  submit(): void {
    if (this.submitting) return;
    if (!this.token) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    if (this.form.controls.new_password.value !== this.form.controls.confirm_password.value) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.submitting = true;
    this.errorMessage = '';
    this.auth
      .acceptInvite(this.slug, this.token, this.form.controls.new_password.value, this.form.controls.confirm_password.value)
      .subscribe({
        next: (session) => {
          this.submitting = false;
          void this.router.navigate(['/t', session.tenant.slug || this.slug, 'dashboard']);
        },
        error: (error: HttpErrorResponse) => {
          this.submitting = false;
          this.errorMessage = error.error?.message || 'Could not set your password. Ask for a new invite link.';
        },
      });
  }
}
