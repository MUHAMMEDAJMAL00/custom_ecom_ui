import { Directive, ElementRef, HostListener, Input, OnDestroy, OnInit, Renderer2 } from '@angular/core';

/**
 * Pointer-driven 3D tilt. CSS reads --tilt-x / --tilt-y / --tilt-glow-* from the
 * host, so the visual treatment stays in the component stylesheet.
 */
@Directive({
  selector: '[appTilt]',
  standalone: false,
})
export class TiltDirective implements OnInit, OnDestroy {
  @Input() tiltMax = 5;

  private frame: number | null = null;
  private enabled = false;

  constructor(
    private el: ElementRef<HTMLElement>,
    private renderer: Renderer2,
  ) {}

  ngOnInit(): void {
    this.enabled = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer.addClass(this.el.nativeElement, 'tilt');
    if (this.enabled) this.renderer.addClass(this.el.nativeElement, 'tilt--interactive');
  }

  @HostListener('mousemove', ['$event'])
  onMove(event: MouseEvent): void {
    if (!this.enabled) return;
    const node = this.el.nativeElement;
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      node.style.setProperty('--tilt-x', `${(-y * this.tiltMax).toFixed(2)}deg`);
      node.style.setProperty('--tilt-y', `${(x * this.tiltMax).toFixed(2)}deg`);
      node.style.setProperty('--tilt-glow-x', `${((x + 0.5) * 100).toFixed(1)}%`);
      node.style.setProperty('--tilt-glow-y', `${((y + 0.5) * 100).toFixed(1)}%`);
    });
  }

  @HostListener('mouseleave')
  @HostListener('blur')
  reset(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    const style = this.el.nativeElement.style;
    style.setProperty('--tilt-x', '0deg');
    style.setProperty('--tilt-y', '0deg');
    style.setProperty('--tilt-glow-x', '50%');
    style.setProperty('--tilt-glow-y', '50%');
  }

  ngOnDestroy(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
  }
}
