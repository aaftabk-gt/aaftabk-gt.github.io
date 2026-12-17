import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { SectionComponent } from '../shared/section.component';
import { RevealDirective } from '../shared/reveal.directive';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, SectionComponent, RevealDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section
      sectionId="projects"
      index="03"
      eyebrow="Projects"
      heading="Selected work"
      lead="Infrastructure, security and software projects from FMCO and Aligarh Muslim University, plus personal work in networking and security."
    >
      <ul class="featured">
        @for (project of featured; track project.title; let i = $index) {
          <li class="card feature" appReveal [revealDelay]="i * 90">
            <p class="feature__org mono">{{ project.category }}</p>
            <h3 class="feature__title">
              <a class="stretched" [routerLink]="['/projects', project.slug]">{{ project.title }}</a>
            </h3>
            @if (project.metric) {
              <p class="feature__metric">
                <span class="mono">{{ project.metric.value }}</span> {{ project.metric.label }}
              </p>
            }
            <p class="feature__summary">{{ project.summary }}</p>
            @if (project.highlights.length) {
              <ul class="feature__highlights">
                @for (h of project.highlights; track h) {
                  <li><app-icon name="check" [size]="16" /> {{ h }}</li>
                }
              </ul>
            }
            <ul class="tags feature__tags" aria-label="Technologies">
              @for (tag of project.tags; track tag) {
                <li class="tag">{{ tag }}</li>
              }
            </ul>
            <span class="feature__more" aria-hidden="true">
              Case study <app-icon name="arrow-right" [size]="16" />
            </span>
          </li>
        }
      </ul>

      <div class="more-head">
        <h3 class="more-head__title">More projects</h3>
        <div class="segmented" role="group" aria-label="Filter projects by organisation">
          <button type="button" class="segmented__btn" [attr.aria-pressed]="selected() === null" (click)="selected.set(null)">
            All <span class="segmented__count">{{ others.length }}</span>
          </button>
          @for (cat of categories; track cat.name) {
            <button
              type="button"
              class="segmented__btn"
              [attr.aria-pressed]="selected() === cat.name"
              (click)="selected.set(cat.name)"
            >
              {{ cat.label }} <span class="segmented__count">{{ cat.count }}</span>
            </button>
          }
        </div>
      </div>

      <p class="visually-hidden" aria-live="polite">Showing {{ filtered().length }} projects</p>

      <ul class="grid">
        @for (project of filtered(); track project.title) {
          <li class="card project">
            <p class="project__meta">
              <span class="project__org mono">{{ project.category }}</span>
              @if (project.ongoing) {
                <span class="badge badge--accent"><span class="status-dot"></span> Ongoing</span>
              }
            </p>
            <h4 class="project__title">
              <a class="stretched" [routerLink]="['/projects', project.slug]">{{ project.title }}</a>
            </h4>
            <p class="project__summary">{{ project.summary }}</p>
            @if (project.highlights.length) {
              <ul class="project__highlights">
                @for (h of project.highlights; track h) {
                  <li>{{ h }}</li>
                }
              </ul>
            }
            <ul class="tags project__tags" aria-label="Technologies">
              @for (tag of project.tags; track tag) {
                <li class="tag">{{ tag }}</li>
              }
            </ul>
            @if (project.links.length) {
              <div class="project__links">
                @for (link of project.links; track link.href) {
                  <a class="link" [href]="link.href" target="_blank" rel="noopener">
                    <app-icon [name]="link.label === 'GitHub' ? 'github' : 'external'" [size]="16" />
                    {{ link.label }}
                    <span class="visually-hidden">for {{ project.title }} (opens in a new tab)</span>
                  </a>
                }
              </div>
            }
          </li>
        }
      </ul>
    </app-section>
  `,
  styleUrl: './projects.component.scss',
})
export class ProjectsComponent {
  private readonly projects = inject(ContentService).projects;

  protected readonly featured = this.projects.filter((p) => p.featured);
  protected readonly others = this.projects.filter((p) => !p.featured);

  /** Organisation filter, in order of first appearance. */
  protected readonly categories = [...new Set(this.others.map((p) => p.category))].map((name) => ({
    name,
    label: name === 'Aligarh Muslim University' ? 'AMU' : name,
    count: this.others.filter((p) => p.category === name).length,
  }));

  protected readonly selected = signal<string | null>(null);

  protected readonly filtered = computed(() => {
    const cat = this.selected();
    return cat ? this.others.filter((p) => p.category === cat) : this.others;
  });
}
