import { Injectable } from '@angular/core';
import { ShopContextService } from '../../core/services/shop-context.service';
import { ShopNavService } from '../../core/services/shop-nav.service';
import { resolveImageUrl } from '../../core/utils/image.util';

/**
 * What every Seller Centre page needs from the shop: its name, logo and currency, plus
 * the storefront's notice bar for short messages. Screens never name the platform.
 */
@Injectable({ providedIn: 'root' })
export class SellerUiService {
  constructor(
    private shop: ShopContextService,
    private nav: ShopNavService,
  ) {}

  get shopName(): string {
    return this.shop.current?.bootstrap.tenant.name || 'our shop';
  }

  get logoUrl(): string {
    const logo = this.shop.current?.bootstrap.tenant.logo_url;
    return logo ? resolveImageUrl(logo) : '';
  }

  /** ISO currency code for the currency pipe (INR when the shop has none set). */
  get currency(): string {
    return this.shop.current?.bootstrap.tenant.currency || 'INR';
  }

  success(message: string): void {
    this.nav.notify(message);
  }

  error(message: string): void {
    this.nav.notify(message);
  }
}
