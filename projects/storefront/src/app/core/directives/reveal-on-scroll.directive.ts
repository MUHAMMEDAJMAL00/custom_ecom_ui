import { Directive, ElementRef, Input, OnDestroy, OnInit } from '@angular/core';

/** Fallback so a section is never left invisible if the observer never fires for it. */
const FALLBACK_MS = 1500;

/** Adds `.is-visible` the first time the host scrolls into view, for a fade/rise-in transition. */
@Directive({
  selector: '[appReveal]',
  standalone: false,
})
export class RevealOnScrollDirective implements OnInit, OnDestroy {
  @Input() appRevealDelay = 0;

  private observer?: IntersectionObserver;
  private timer?: ReturnType<typeof setTimeout>;
  private fallback?: ReturnType<typeof setTimeout>;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    const node = this.el.nativeElement;
    node.classList.add('reveal');

    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-visible');
      return;
    }

    // threshold 0: a section taller than the viewport can never reach a ratio like 0.15
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        this.observer?.disconnect();
        this.timer = setTimeout(() => this.show(), this.appRevealDelay);
      },
      { threshold: 0, rootMargin: '0px 0px -40px 0px' },
    );
    this.observer.observe(node);
    this.fallback = setTimeout(() => {
      if (node.getBoundingClientRect().top < window.innerHeight) this.show();
    }, FALLBACK_MS);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    clearTimeout(this.timer);
    clearTimeout(this.fallback);
  }

  private show(): void {
    this.observer?.disconnect();
    clearTimeout(this.fallback);
    this.el.nativeElement.classList.add('is-visible');
  }
}
