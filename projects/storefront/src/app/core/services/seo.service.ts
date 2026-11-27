import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface PageSeo {
  title: string;
  description?: string;
  keywords?: string;
  image?: string | null;
  url?: string;
  type?: 'website' | 'product' | 'article';
}

/** Small wrapper for document title, description and social tags. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  constructor(
    private title: Title,
    private meta: Meta,
    @Inject(DOCUMENT) private doc: Document,
  ) {}

  setPage(seo: PageSeo): void {
    const title = (seo.title || '').trim();
    const description = (seo.description || '').trim();
    const url = seo.url || this.doc.location?.href || '';

    if (title) this.title.setTitle(title);
    this.upsert('name', 'description', description);
    this.upsert('name', 'keywords', (seo.keywords || '').trim());
    this.upsert('property', 'og:title', title);
    this.upsert('property', 'og:description', description);
    this.upsert('property', 'og:type', seo.type || 'website');
    this.upsert('property', 'og:url', url);
    this.upsert('name', 'twitter:card', seo.image ? 'summary_large_image' : 'summary');
    this.upsert('name', 'twitter:title', title);
    this.upsert('name', 'twitter:description', description);
    if (seo.image) {
      const image = this.absolute(seo.image);
      this.upsert('property', 'og:image', image);
      this.upsert('name', 'twitter:image', image);
    }
    this.canonical(url);
  }

  setJsonLd(id: string, data: unknown | null): void {
    const existing = this.doc.getElementById(id);
    if (existing) existing.remove();
    if (!data) return;
    const script = this.doc.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    this.doc.head.appendChild(script);
  }

  private upsert(attr: 'name' | 'property', key: string, content: string): void {
    if (!content) return;
    this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
  }

  private canonical(url: string): void {
    if (!url) return;
    let link = this.doc.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;
  }

  private absolute(value: string): string {
    if (/^https?:\/\//i.test(value)) return value;
    return `${this.doc.location?.origin || ''}${value.startsWith('/') ? '' : '/'}${value}`;
  }
}
