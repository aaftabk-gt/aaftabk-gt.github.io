import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContentService } from '../core/content.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-social-links',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="social" aria-label="Social links">
      @for (link of social; track link.href) {
        <li>
          <a
            class="icon-btn"
            [href]="link.href"
            [attr.aria-label]="link.label"
            [attr.title]="link.label"
            [attr.target]="link.network === 'email' ? null : '_blank'"
            rel="noopener"
          >
            <app-icon [name]="link.network" />
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    .social {
      display: flex;
      gap: 0.5rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
  `,
})
export class SocialLinksComponent {
  protected readonly social = inject(ContentService).site.social;
}
