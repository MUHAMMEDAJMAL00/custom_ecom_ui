import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { SellerService } from '../../core/services/seller.service';

@Injectable({ providedIn: 'root' })
export class SellerGuard implements CanActivate {
  constructor(private seller: SellerService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    return this.seller.isLoggedIn ? true : this.router.parseUrl('/seller/login');
  }
}
