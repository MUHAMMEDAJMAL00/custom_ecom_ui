import { Component, Input } from '@angular/core';

/**
 * Neutral placeholder cards for an empty catalogue. Used by the layout homes so the
 * page keeps its shape before the shop adds products, categories or brands.
 */
@Component({
  selector: 'app-empty-cards',
  standalone: false,
  templateUrl: './empty-cards.component.html',
  styleUrls: ['./empty-cards.component.scss'],
})
export class EmptyCardsComponent {
  @Input() count = 4;
  @Input() label = 'Coming soon';
  @Input() icon = 'bi-box-seam';
  @Input() compact = false;

  get slots(): number[] {
    return Array.from({ length: Math.max(1, this.count) }, (_, i) => i);
  }
}
