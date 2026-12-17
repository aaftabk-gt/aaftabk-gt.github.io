import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContentService } from '../core/content.service';
import { SectionComponent } from '../shared/section.component';
import { RevealDirective } from '../shared/reveal.directive';

/** Skills as a spec sheet: one row per area, label on the left, items on the right. */
@Component({
  selector: 'app-skills',
  imports: [SectionComponent, RevealDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section sectionId="skills" index="04" eyebrow="Skills" heading="Technical skills" [lead]="skills.intro">
      <dl class="sheet card">
        @for (group of skills.groups; track group.title; let i = $index) {
          <div class="row" appReveal [revealDelay]="(i % 3) * 60">
            <dt class="row__label">
              <span class="row__index mono">{{ (i + 1).toString().padStart(2, '0') }}</span>
              {{ group.title }}
            </dt>
            <dd class="row__items">
              <ul>
                @for (skill of group.items; track skill.title) {
                  <li class="item">
                    @if (skill.icon) {
                      <img [src]="skill.icon" alt="" width="16" height="16" loading="lazy" decoding="async" />
                    }
                    {{ skill.title }}
                  </li>
                }
              </ul>
            </dd>
          </div>
        }
      </dl>
    </app-section>
  `,
  styles: `
    .sheet {
      margin: 0;
      overflow: hidden;
    }
    .row {
      display: grid;
      gap: 0.75rem 2rem;
      padding: 1.5rem 1.75rem;
    }
    .row + .row {
      border-top: 1px solid var(--border);
    }
    @media (min-width: 860px) {
      .row {
        grid-template-columns: 15rem 1fr;
      }
    }
    .row__label {
      display: flex;
      align-items: baseline;
      gap: 0.75rem;
      font-weight: 600;
    }
    .row__index {
      color: var(--accent);
      font-size: 0.75rem;
    }
    .row__items {
      margin: 0;
    }
    .row__items ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .item {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.25rem 0.7rem;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      background: var(--bg);
      color: var(--text-muted);
      font-size: 0.875rem;
      transition:
        color 0.2s,
        border-color 0.2s;
    }
    .item:hover {
      color: var(--text);
      border-color: var(--border-strong);
    }
    .item img {
      width: 1rem;
      height: 1rem;
      object-fit: contain;
    }
    :host-context([data-theme='dark']) .item img {
      padding: 1px;
      border-radius: 3px;
      background: #eef1f5;
    }
  `,
})
export class SkillsComponent {
  protected readonly skills = inject(ContentService).skills;
}
