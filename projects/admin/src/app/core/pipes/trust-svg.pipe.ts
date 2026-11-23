import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Nav icons are static inline SVG fragments from tenant-nav-config.ts. Only allow the
 * small, known-safe subset used there; anything else is dropped instead of trusted.
 * No event handlers, links, styles or script-capable attributes can pass.
 */
const SAFE_ICON =
  /^(?:\s*<(?:path|rect|circle|line|polyline|polygon|ellipse)\b(?:\s+[a-z][a-z0-9-]*="[^"<>]*")*\s*\/?>\s*)+$/i;

@Pipe({ name: 'trustSvg', standalone: false })
export class TrustSvgPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(markup: string): SafeHtml | string {
    const value = String(markup || '');
    if (
      !SAFE_ICON.test(value) ||
      /\son[a-z]+\s*=/i.test(value) ||
      /\b(?:href|style)\s*=/i.test(value)
    ) {
      return '';
    }
    return this.sanitizer.bypassSecurityTrustHtml(value);
  }
}
