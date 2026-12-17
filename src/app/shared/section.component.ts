import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  input,
} from '@angular/core';
import { ScrollSpyService } from '../core/scroll-spy.service';
import { RevealDirective } from './reveal.directive';

/** A page section: anchor id, numbered mono eyebrow, heading and optional lead. */
@Component({
  selector: 'app-section',
  imports: [RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    class: 'section',
    '[id]': 'sectionId()',
    '[attr.aria-labelledby]': 'sectionId() + "-title"',
  },
  template: `
    <div class="container">
      <header class="section__header" appReveal>
        <p class="eyebrow">
          <span class="section__index">{{ index() }}</span>
          <span class="section__rule" aria-hidden="true"></span>
          {{ eyebrow() }}
        </p>
        <h2 class="section__title" [id]="sectionId() + '-title'">{{ heading() }}</h2>
        @if (lead()) {
          <p class="section__lead">{{ lead() }}</p>
        }
      </header>
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: block;
      padding-block: clamp(4.5rem, 10vw, 7.5rem);
      scroll-margin-top: calc(var(--header-height) - 1px);
    }
    .section__header {
      margin-bottom: clamp(2.25rem, 5vw, 3.5rem);
      max-width: 44rem;
    }
    .section__index {
      color: var(--text-faint);
    }
    .section__rule {
      width: 1.5rem;
      height: 1px;
      background: currentColor;
      opacity: 0.6;
    }
    .section__title {
      font-size: clamp(1.9rem, 4.5vw, 2.75rem);
      margin: 0.85rem 0 0;
    }
    .section__lead {
      color: var(--text-muted);
      font-size: 1.1rem;
      margin: 1rem 0 0;
    }
  `,
})
export class SectionComponent {
  readonly sectionId = input.required<string>();
  readonly index = input.required<string>();
  readonly eyebrow = input.required<string>();
  readonly heading = input.required<string>();
  readonly lead = input<string>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const spy = inject(ScrollSpyService);
    afterNextRender(() => spy.register(element));
    inject(DestroyRef).onDestroy(() => spy.unregister(element));
  }
}
