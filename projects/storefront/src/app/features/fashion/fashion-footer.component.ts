import { Component, HostBinding, Input } from '@angular/core';
import { Router } from '@angular/router';
import { StoreCategory, StorefrontBootstrap } from '../../core/models/storefront.model';
import { StorefrontApiService } from '../../core/services/storefront-api.service';
import { ShopContextService } from '../../core/services/shop-context.service';

/** Fashion template footer: newsletter band, link columns, contact and payment badges. */
@Component({
  selector: 'app-fashion-footer',
  standalone: false,
  template: `
    @if (newsletterEnabled) {
      <section class="ff-news">
        <div class="ff-container ff-news__inner">
          <div>
            <strong><i class="bi bi-envelope-paper"></i> {{ news?.title || 'Get style updates in your inbox' }}</strong>
            @if (news ? news.subtitle : true) { <span>{{ news ? news.subtitle : 'New arrivals and offers, no spam.' }}</span> }
          </div>
          <form (submit)="subscribe(); $event.preventDefault()">
            <input type="email" name="email" [(ngModel)]="email" placeholder="Your email address" required />
            <button type="submit" [disabled]="subscribing">{{ subscribing ? '…' : (news?.cta_label || 'Subscribe') }}</button>
          </form>
          @if (message) { <small class="ff-news__msg">{{ message }}</small> }
        </div>
      </section>
    }
    <footer class="ff">
      <div class="ff-container ff__grid">
        <div class="ff__brand">
          <span class="ff__logo"><i class="bi bi-flower2"></i> {{ bootstrap.tenant.name }}</span>
          <p>{{ footer?.subtitle || bootstrap.seo.description || 'Dresses and apparel with easy returns and fast delivery.' }}</p>
          @if (socials.length) {
            <span class="ff__social">
              @for (s of socials; track $index) {
                <a [href]="s.url" target="_blank" rel="noopener noreferrer" [attr.aria-label]="s.label"><i class="bi" [ngClass]="s.icon"></i></a>
              }
            </span>
          }
          <a [href]="'mailto:' + bootstrap.tenant.email"><i class="bi bi-envelope"></i> {{ bootstrap.tenant.email }}</a>
          @if (bootstrap.tenant.phone) {
            <a [href]="'tel:' + bootstrap.tenant.phone"><i class="bi bi-telephone"></i> {{ bootstrap.tenant.phone }}</a>
          }
        </div>
        <div>
          <h4>Shop</h4>
          @for (c of categories.slice(0, 6); track c.id) {
            <a (click)="go(['/catalog', 'category', c.slug])" tabindex="0" role="link" (keydown.enter)="go(['/catalog', 'category', c.slug])">{{ c.name }}</a>
          }
          <a (click)="go(['/catalog'])" tabindex="0" role="link" (keydown.enter)="go(['/catalog'])">All products</a>
        </div>
        <div>
          <h4>Customer service</h4>
          <a (click)="go(['/my-orders'])" tabindex="0" role="link" (keydown.enter)="go(['/my-orders'])">Track your order</a>
          <a (click)="go(['/pages', 'refund'])" tabindex="0" role="link" (keydown.enter)="go(['/pages', 'refund'])">Returns &amp; exchanges</a>
          <a (click)="go(['/account'])" tabindex="0" role="link" (keydown.enter)="go(['/account'])">My account</a>
          <a (click)="go(['/cart'])" tabindex="0" role="link" (keydown.enter)="go(['/cart'])">Cart</a>
        </div>
        <div>
          <h4>Company</h4>
          <a (click)="go(['/pages', 'about'])" tabindex="0" role="link" (keydown.enter)="go(['/pages', 'about'])">About us</a>
          <a (click)="go(['/pages', 'terms'])" tabindex="0" role="link" (keydown.enter)="go(['/pages', 'terms'])">Terms &amp; conditions</a>
          <a (click)="go(['/pages', 'privacy'])" tabindex="0" role="link" (keydown.enter)="go(['/pages', 'privacy'])">Privacy policy</a>
          @if (bootstrap.features['marketplace']) {
            <a (click)="go(['/seller', 'register'])" tabindex="0" role="link" (keydown.enter)="go(['/seller', 'register'])">Sell with us</a>
          }
        </div>
      </div>
      <div class="ff-container ff__bottom">
        <span>&copy; {{ year }} {{ bootstrap.tenant.name }}. All rights reserved.</span>
        @if (payLine) { <span class="ff__pay"><i class="bi bi-credit-card-2-front"></i> {{ payLine }}</span> }
      </div>
    </footer>
  `,
  styles: [`
    :host { display: block; font-family: var(--font-body); }
    a { cursor: pointer; color: inherit; text-decoration: none; }
    .ff-container { width: var(--page-width); margin: 0 auto; }
    .ff-news { color: #fff; background: var(--brand-primary); }
    .ff-news__inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 22px 0; }
    .ff-news__inner strong { display: block; font-size: 1.05rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.01em; }
    .ff-news__inner strong i { color: #ffd6d6; }
    .ff-news__inner span { font-size: 0.85rem; opacity: 0.85; }
    .ff-news form { display: flex; flex: 0 1 440px; height: 44px; overflow: hidden; background: #fff; border-radius: 2px; }
    .ff-news input { flex: 1; min-width: 0; padding: 0 14px; font: inherit; border: 0; outline: none; }
    .ff-news button { padding: 0 22px; font: inherit; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #fff; background: #d7263d; border: 0; cursor: pointer; }
    .ff-news__msg { flex-basis: 100%; text-align: right; }
    .ff { padding: 40px 0 0; color: rgba(255, 255, 255, 0.72); background: var(--bg-dark); }
    .ff__grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 28px; padding-bottom: 30px; }
    .ff__grid h4 { margin: 0 0 12px; font-size: 0.82rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #fff; }
    .ff__grid a { display: block; padding: 4px 0; font-size: 0.85rem; }
    .ff__grid a:hover { color: #fff; }
    .ff__brand p { margin: 10px 0 12px; font-size: 0.85rem; line-height: 1.6; }
    .ff__brand a i { margin-right: 6px; color: #d7263d; }
    .ff__social { display: flex; gap: 8px; margin-top: 12px; }
    .ff__social a { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.1); }
    .ff__social a i { margin: 0; color: #fff; }
    .ff__logo { font-size: 1.3rem; font-weight: 800; letter-spacing: -0.01em; color: #fff; }
    .ff__logo i { color: #d7263d; }
    .ff__bottom { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; padding: 14px 0; font-size: 0.78rem; border-top: 1px solid rgba(255, 255, 255, 0.12); }
    @media (max-width: 860px) { .ff__grid { grid-template-columns: 1fr 1fr; } .ff__brand { grid-column: 1 / -1; } }
  `],
})
export class FashionFooterComponent {
  @Input({ required: true }) bootstrap!: StorefrontBootstrap;
  @Input() categories: StoreCategory[] = [];

  /** Website → Home Sections → Footer: switched off hides it on every page. */
  @HostBinding('style.display') get footerDisplay(): string | null {
    return this.bootstrap?.hidden_sections?.includes('footer') ? 'none' : null;
  }

  readonly year = new Date().getFullYear();
  email = '';
  subscribing = false;
  message = '';

  constructor(
    private router: Router,
    private api: StorefrontApiService,
    private shop: ShopContextService,
  ) {}

  get newsletterEnabled(): boolean {
    return this.bootstrap.features['newsletter'] === true && !this.bootstrap.hidden_sections?.includes('newsletter');
  }

  // ── Copy from Website → Home Sections (Newsletter band, Footer) ──
  get news() { return this.bootstrap?.site?.newsletter; }
  get footer() { return this.bootstrap?.site?.footer; }
  get payLine(): string { return this.footer ? this.footer.cta_label || '' : 'Cards · UPI · Net banking · Wallets'; }
  /** Social links: cards on the Footer section (icon + web address). */
  get socials(): { icon: string; label: string; url: string }[] {
    return (this.footer?.items ?? []).filter((i) => !!i.link_url).map((i) => ({ icon: i.icon || 'bi-link-45deg', label: i.title, url: i.link_url! }));
  }

  go(path: string[]): void {
    void this.router.navigate(path);
  }

  subscribe(): void {
    const email = this.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      this.message = 'Please enter a valid email address.';
      return;
    }
    this.subscribing = true;
    this.api.newsletter(this.shop.slug, email).subscribe({
      next: (res) => {
        this.subscribing = false;
        this.message = res?.message || 'Thanks for subscribing!';
        this.email = '';
      },
      error: () => {
        this.subscribing = false;
        this.message = 'Could not subscribe right now. Please try again.';
      },
    });
  }
}
