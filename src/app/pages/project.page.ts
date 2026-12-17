import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { SeoService } from '../core/seo.service';
import { formatPeriod } from '../core/dates';
import { IconComponent } from '../shared/icon.component';

/** Case-study page for one project: `/projects/:slug`. */
@Component({
  selector: 'app-project-page',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="container page">
      <a class="back link" routerLink="/" fragment="projects">
        <app-icon name="arrow-left" [size]="16" /> All projects
      </a>

      @if (project(); as p) {
        <header class="head">
          <p class="head__meta mono">
            <span>{{ p.category }}</span>
            @if (p.ongoing) {
              <span class="badge badge--accent"><span class="status-dot"></span> Ongoing</span>
            }
          </p>
          <h1 class="head__title">{{ p.title }}</h1>
          <p class="head__lead">{{ p.summary }}</p>
          @if (p.metric) {
            <p class="head__metric">
              <span class="mono">{{ p.metric.value }}</span> {{ p.metric.label }}
            </p>
          }
        </header>

        <div class="layout">
          <div class="body">
            @for (para of p.details ?? []; track $index) {
              <p>{{ para }}</p>
            }
            @if (p.highlights.length) {
              <h2 class="body__heading">What I did</h2>
              <ul class="checks">
                @for (h of p.highlights; track h) {
                  <li><app-icon name="check" [size]="18" /> {{ h }}</li>
                }
              </ul>
            }
            @if (job(); as j) {
              <h2 class="body__heading">Context</h2>
              <p>
                Delivered as <strong>{{ j.role }}</strong> at {{ j.company }}
                ({{ period() }}).
              </p>
            }
          </div>

          <aside class="card facts" aria-label="Project facts">
            <dl>
              <div>
                <dt class="mono">Organisation</dt>
                <dd>{{ p.category }}</dd>
              </div>
              <div>
                <dt class="mono">Status</dt>
                <dd>{{ p.ongoing ? 'In progress' : 'Delivered' }}</dd>
              </div>
              @if (job(); as j) {
                <div>
                  <dt class="mono">During role</dt>
                  <dd>{{ period() }}</dd>
                </div>
              }
              <div>
                <dt class="mono">Stack &amp; scope</dt>
                <dd>
                  <ul class="tags">
                    @for (tag of p.tags; track tag) {
                      <li class="tag">{{ tag }}</li>
                    }
                  </ul>
                </dd>
              </div>
            </dl>
            @if (p.links.length) {
              <div class="facts__links">
                @for (link of p.links; track link.href) {
                  <a class="btn btn--ghost btn--sm" [href]="link.href" target="_blank" rel="noopener">
                    <app-icon [name]="link.label === 'GitHub' ? 'github' : 'external'" [size]="16" />
                    {{ link.label }}
                  </a>
                }
              </div>
            }
            <a
              class="btn btn--primary btn--sm facts__cta"
              routerLink="/"
              fragment="contact"
              [queryParams]="{ about: p.title }"
            >
              Discuss a similar project <app-icon name="arrow-right" [size]="16" />
            </a>
          </aside>
        </div>

        @if (related().length) {
          <section class="related" aria-labelledby="related-heading">
            <h2 id="related-heading" class="related__heading">More from {{ p.category }}</h2>
            <ul class="related__grid">
              @for (r of related(); track r.slug) {
                <li class="card related__card">
                  <a class="related__link" [routerLink]="['/projects', r.slug]">{{ r.title }}</a>
                  <p>{{ r.summary }}</p>
                </li>
              }
            </ul>
          </section>
        }

        <nav class="pager" aria-label="Project navigation">
          @if (prev(); as pr) {
            <a class="pager__link" [routerLink]="['/projects', pr.slug]">
              <span class="mono">← Previous</span> {{ pr.title }}
            </a>
          } @else {
            <span></span>
          }
          @if (next(); as nx) {
            <a class="pager__link pager__link--next" [routerLink]="['/projects', nx.slug]">
              <span class="mono">Next →</span> {{ nx.title }}
            </a>
          }
        </nav>
      } @else {
        <div class="missing">
          <h1>Project not found</h1>
          <p>It may have been renamed.</p>
          <a class="btn btn--primary" routerLink="/" fragment="projects">See all projects</a>
        </div>
      }
    </article>
  `,
  styleUrl: './project.page.scss',
})
export default class ProjectPage {
  /** Bound from the `:slug` route parameter. */
  readonly slug = input.required<string>();

  private readonly content = inject(ContentService);
  private readonly seo = inject(SeoService);

  protected readonly project = computed(() => this.content.projectBySlug(this.slug()));
  private readonly index = computed(() => this.content.projects.findIndex((p) => p.slug === this.slug()));

  protected readonly job = computed(() => {
    const p = this.project();
    return p ? this.content.jobFor(p) : undefined;
  });
  protected readonly period = computed(() => {
    const j = this.job();
    return j ? formatPeriod(j.start, j.end) : '';
  });

  protected readonly prev = computed(() => this.content.projects[this.index() - 1]);
  protected readonly next = computed(() => this.content.projects[this.index() + 1]);

  protected readonly related = computed(() => {
    const p = this.project();
    if (!p) return [];
    return this.content.projects.filter((r) => r.category === p.category && r.slug !== p.slug).slice(0, 3);
  });

  constructor() {
    effect(() => {
      const p = this.project();
      if (p) {
        this.seo.apply(p.title, { description: p.summary, path: `projects/${p.slug}` });
      } else {
        this.seo.apply('Project not found');
      }
    });
  }
}
