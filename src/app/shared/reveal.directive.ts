import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';

/**
 * Fades an element in when it scrolls into view. Elements already on screen,
 * the prerendered HTML and visitors who prefer reduced motion get no animation,
 * so content is never hidden by default.
 */
@Directive({ selector: '[appReveal]' })
export class RevealDirective {
  /** Delay in ms, for staggering items in a list. */
  readonly revealDelay = input(0);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (element.getBoundingClientRect().top < window.innerHeight) return;

      element.classList.add('reveal');
      element.style.transitionDelay = `${this.revealDelay()}ms`;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          element.classList.add('reveal--visible');
          observer.disconnect();
        },
        { rootMargin: '0px 0px -10% 0px' },
      );
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
