import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { IconComponent } from '../shared/icon.component';

/** Reading-progress bar along the top and a back-to-top button. */
@Component({
  selector: 'app-scroll-extras',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="progress" [style.transform]="'scaleX(' + progress() + ')'" aria-hidden="true"></div>
    <button
      type="button"
      class="icon-btn to-top"
      [class.to-top--visible]="progress() > 0.15"
      aria-label="Back to top"
      (click)="toTop()"
    >
      <app-icon name="arrow-up" />
    </button>
  `,
  styles: `
    .progress {
      position: fixed;
      inset: 0 0 auto;
      z-index: 60;
      height: 3px;
      background: var(--accent);
      transform-origin: left;
    }
    .to-top {
      position: fixed;
      right: 1.25rem;
      bottom: 1.25rem;
      z-index: 40;
      width: 3rem;
      height: 3rem;
      background: var(--surface);
      border: 1px solid var(--border);
      box-shadow: var(--shadow-lg);
      opacity: 0;
      visibility: hidden;
      transform: translateY(0.5rem);
      transition:
        opacity 0.2s,
        transform 0.2s,
        visibility 0.2s;
    }
    .to-top--visible {
      opacity: 1;
      visibility: visible;
      transform: none;
    }
  `,
})
export class ScrollExtrasComponent {
  protected readonly progress = signal(0);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      let frame = 0;
      const update = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          this.progress.set(max > 0 ? Math.min(1, window.scrollY / max) : 0);
        });
      };
      update();
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update, { passive: true });
      destroyRef.onDestroy(() => {
        window.removeEventListener('scroll', update);
        window.removeEventListener('resize', update);
      });
    });
  }

  protected toTop(): void {
    window.scrollTo({ top: 0 });
    document.querySelector<HTMLElement>('.brand')?.focus({ preventScroll: true });
  }
}
