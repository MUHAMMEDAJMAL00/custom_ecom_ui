import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, CanMatch, Route, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ShopContextService } from '../services/shop-context.service';

/**
 * Blocks pages whose storefront module is disabled for the shop. As canMatch it also
 * keeps a lazy feature (e.g. the Seller Centre) from loading at all.
 */
@Injectable({ providedIn: 'root' })
export class StorefrontFeatureGuard implements CanActivate, CanMatch {
  constructor(
    private shop: ShopContextService,
    private router: Router,
  ) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
    return this.check(route.data['feature']);
  }

  canMatch(route: Route): Observable<boolean | UrlTree> {
    return this.check(route.data?.['feature']);
  }

  private check(feature: string | undefined): Observable<boolean | UrlTree> {
    if (!feature) return of(true);

    return this.shop.load().pipe(
      map((ctx) =>
        ctx.bootstrap.features[feature] === true
          ? true
          : this.router.createUrlTree(['/']),
      ),
      catchError(() => of(this.router.createUrlTree(['/']))),
    );
  }
}
