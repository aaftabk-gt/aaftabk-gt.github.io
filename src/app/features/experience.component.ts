import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ContentService } from '../core/content.service';
import { formatDuration, formatPeriod, monthsBetween } from '../core/dates';
import { SectionComponent } from '../shared/section.component';
import { RevealDirective } from '../shared/reveal.directive';
import { IconComponent } from '../shared/icon.component';

/** Bullets shown before "Show more" on long roles. */
const VISIBLE_POINTS = 3;

@Component({
  selector: 'app-experience',
  imports: [SectionComponent, RevealDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section
      sectionId="experience"
      index="02"
      eyebrow="Experience"
      heading="Where I've worked"
      lead="Infrastructure, networking and software roles across Saudi Arabia and India, most recent first."
    >
      <ol class="log">
        @for (job of jobs; track job.company; let i = $index) {
          <li class="job" [class.job--current]="job.current" appReveal>
            <div class="job__when">
              <p class="job__period mono">{{ job.period }}</p>
              <p class="job__duration mono">{{ job.duration }}</p>
              @if (job.location) {
                <p class="job__location">{{ job.location }}</p>
              }
            </div>

            <span class="job__node" aria-hidden="true">
              @if (job.current) {
                <span class="status-dot"></span>
              }
            </span>

            <article class="job__body">
              <header>
                @if (job.current) {
                  <span class="badge badge--accent">Current role</span>
                }
                <h3 class="job__role">{{ job.role }}</h3>
                @if (job.focus) {
                  <p class="job__focus">{{ job.focus }}</p>
                }
                <p class="job__company">{{ job.company }}</p>
              </header>

              <ul class="job__points" [id]="'job-points-' + i">
                @for (point of job.points; track point; let p = $index) {
                  @if (p < visibleCount || expanded().has(i)) {
                    <li>{{ point }}</li>
                  }
                }
              </ul>

              @if (job.points.length > visibleCount) {
                <button
                  type="button"
                  class="job__toggle"
                  [attr.aria-expanded]="expanded().has(i)"
                  [attr.aria-controls]="'job-points-' + i"
                  (click)="toggle(i)"
                >
                  {{ expanded().has(i) ? 'Show less' : 'Show ' + (job.points.length - visibleCount) + ' more' }}
                  <app-icon name="chevron-down" [size]="16" [class.flip]="expanded().has(i)" />
                </button>
              }
            </article>
          </li>
        }
      </ol>
    </app-section>
  `,
  styleUrl: './experience.component.scss',
})
export class ExperienceComponent {
  protected readonly visibleCount = VISIBLE_POINTS;
  protected readonly expanded = signal<ReadonlySet<number>>(new Set());

  protected readonly jobs = inject(ContentService).experience.map((job) => {
    // "Programmer (Linux System Administration & Full-Stack Development)" → title + focus
    const match = /^(.*?)\s*\((.+)\)$/.exec(job.role);
    return {
      role: match ? match[1] : job.role,
      focus: match?.[2],
      company: job.company,
      location: job.location,
      period: formatPeriod(job.start, job.end),
      duration: formatDuration(monthsBetween(job.start, job.end)),
      current: job.end === null,
      points: job.points,
    };
  });

  protected toggle(index: number): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }
}
