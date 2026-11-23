import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SellerUiService } from '../../seller-ui.service';

/** Slim Seller Centre bar used instead of the shopping header on every seller page. */
@Component({
  standalone: false,
  selector: 'app-seller-topbar',
  templateUrl: './seller-topbar.component.html',
  styleUrl: './seller-topbar.component.scss',
})
export class SellerTopbarComponent {
  /** Signed-in pages show "Sign out"; the login/register pages show the other auth link. */
  @Input() signedIn = false;
  @Input() mode: 'login' | 'register' = 'login';
  @Output() signOut = new EventEmitter<void>();

  constructor(readonly ui: SellerUiService) {}
}
