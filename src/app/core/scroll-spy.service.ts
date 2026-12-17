import { Injectable, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Tracks which page section is in the middle of the viewport, so the navbar
 * can highlight it. Sections register themselves (see SectionComponent).
 */
@Injectable({ providedIn: 'root' })
export class ScrollSpyService implements OnDestroy {
  readonly active = signal<string>('');

  private readonly observer = isPlatformBrowser(inject(PLATFORM_ID))
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) this.active.set(entry.target.id);
          }
        },
        // A thin band across the middle of the screen decides the active section.
        { rootMargin: '-45% 0px -50% 0px' },
      )
    : null;

  register(element: HTMLElement): void {
    this.observer?.observe(element);
  }

  unregister(element: HTMLElement): void {
    this.observer?.unobserve(element);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}
