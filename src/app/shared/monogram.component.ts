import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ContentService } from '../core/content.service';

/** The "AK" logo mark: initials in a rounded square with an accent corner. */
@Component({
  selector: 'app-monogram',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.--size]': 'size() + "px"' },
  template: `<span>{{ initials }}</span>`,
  styles: `
    :host {
      position: relative;
      display: inline-grid;
      place-items: center;
      width: var(--size);
      height: var(--size);
      border-radius: calc(var(--size) * 0.28);
      background: var(--text);
      color: var(--bg);
      font-family: var(--font-mono);
      font-size: calc(var(--size) * 0.4);
      font-weight: 700;
      letter-spacing: -0.04em;
      flex-shrink: 0;
    }
    :host::after {
      content: '';
      position: absolute;
      right: calc(var(--size) * 0.14);
      bottom: calc(var(--size) * 0.14);
      width: calc(var(--size) * 0.16);
      height: calc(var(--size) * 0.16);
      border-radius: 50%;
      background: var(--accent);
    }
  `,
})
export class MonogramComponent {
  readonly size = input(34);
  protected readonly initials = inject(ContentService).site.initials;
}
