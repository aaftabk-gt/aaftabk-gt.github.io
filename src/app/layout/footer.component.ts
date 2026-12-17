import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContentService } from '../core/content.service';
import { SocialLinksComponent } from '../shared/social-links.component';
import { MonogramComponent } from '../shared/monogram.component';

@Component({
  selector: 'app-footer',
  imports: [SocialLinksComponent, MonogramComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="footer">
      <div class="container footer__inner">
        <div class="footer__id">
          <app-monogram [size]="28" />
          <p>© {{ year }} {{ name }}</p>
        </div>
        <p class="footer__hint">Press <kbd>Ctrl</kbd> <kbd>K</kbd> to navigate</p>
        <app-social-links />
      </div>
    </footer>
  `,
  styles: `
    .footer {
      border-top: 1px solid var(--border);
      padding-block: 2rem;
      color: var(--text-faint);
      font-size: 0.875rem;
    }
    .footer__inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem 2rem;
    }
    .footer__id {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    p {
      margin: 0;
    }
    .footer__hint {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
    }
    @media (max-width: 1000px) {
      .footer__hint {
        display: none;
      }
    }
  `,
})
export class FooterComponent {
  protected readonly name = inject(ContentService).site.name;
  protected readonly year = new Date().getFullYear();
}
