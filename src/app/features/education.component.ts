import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContentService } from '../core/content.service';
import { formatPeriod } from '../core/dates';
import { SectionComponent } from '../shared/section.component';
import { RevealDirective } from '../shared/reveal.directive';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-education',
  imports: [SectionComponent, RevealDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section sectionId="education" index="05" eyebrow="Education" heading="Education &amp; training">
      <div class="cols">
        <section appReveal>
          <h3 class="col__title"><app-icon name="graduation" [size]="18" /> Education</h3>
          <ol class="list">
            @for (item of education; track item.degree) {
              <li class="entry">
                <p class="entry__period mono">{{ item.period }}</p>
                <h4 class="entry__title">{{ item.degree }}</h4>
                <p class="entry__sub">{{ item.institution }} · {{ item.location }}</p>
              </li>
            }
          </ol>
        </section>

        <section appReveal [revealDelay]="100">
          <h3 class="col__title"><app-icon name="shield" [size]="18" /> Courses &amp; certifications</h3>
          <ul class="list">
            @for (course of courses; track course.title) {
              <li class="entry">
                <h4 class="entry__title">{{ course.title }}</h4>
                @if (course.provider) {
                  <p class="entry__sub">{{ course.provider }}</p>
                }
              </li>
            }
          </ul>
        </section>
      </div>
    </app-section>
  `,
  styles: `
    .cols {
      display: grid;
      gap: 3rem 4rem;
    }
    @media (min-width: 860px) {
      .cols {
        grid-template-columns: 1fr 1fr;
      }
    }
    .col__title {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin: 0 0 0.5rem;
      font-size: 0.8rem;
      font-family: var(--font-mono);
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-faint);
    }
    .col__title app-icon {
      color: var(--accent);
    }
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .entry {
      padding: 1.1rem 0;
      border-bottom: 1px solid var(--border);
    }
    .entry__period {
      margin: 0 0 0.3rem;
      color: var(--text-faint);
      font-size: 0.75rem;
    }
    .entry__title {
      margin: 0;
      font-size: 1.02rem;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .entry__sub {
      margin: 0.25rem 0 0;
      color: var(--text-muted);
      font-size: 0.9rem;
    }
  `,
})
export class EducationComponent {
  private readonly content = inject(ContentService);
  protected readonly courses = this.content.courses;
  protected readonly education = this.content.education.map((item) => ({
    ...item,
    period: formatPeriod(item.start, item.end),
  }));
}
