import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SeoService } from '../core/seo.service';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container not-found">
      <p class="eyebrow">Error 404</p>
      <h1>This page doesn't exist</h1>
      <p>The link may be old, or the address may have a typo.</p>
      <a class="btn btn--primary" routerLink="/">
        Go to the home page <app-icon name="arrow-right" [size]="18" />
      </a>
    </div>
  `,
  styles: `
    .not-found {
      min-height: 80svh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-start;
      padding-top: var(--header-height);
    }
    h1 {
      font-size: clamp(2rem, 6vw, 3.5rem);
      margin: 0.5rem 0;
    }
    p {
      color: var(--text-muted);
      margin: 0 0 2rem;
    }
  `,
})
export default class NotFoundPage {
  constructor() {
    inject(SeoService).apply('Page not found');
    inject(Meta).updateTag({ name: 'robots', content: 'noindex' });
  }
}
