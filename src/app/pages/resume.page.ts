import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { SeoService } from '../core/seo.service';
import { formatPeriod } from '../core/dates';
import { IconComponent } from '../shared/icon.component';

/**
 * The CV as a web page, generated from the portfolio content. The downloadable PDF is
 * built separately from cv/resume.html (`npm run cv`).
 */
@Component({
  selector: 'app-resume-page',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page">
      <div class="toolbar no-print">
        <a class="link back" routerLink="/"><app-icon name="arrow-left" [size]="16" /> Portfolio</a>
        <div class="toolbar__actions">
          <a class="btn btn--primary btn--sm" [href]="site.cvFile" download>
            <app-icon name="download" [size]="16" /> Download CV (PDF)
          </a>
        </div>
      </div>

      <article class="sheet" aria-label="Résumé">
        <header class="cv-head">
          <h1 class="cv-name">{{ site.name }}</h1>
          <p class="cv-roles">{{ site.roles.join(' · ') }}</p>
          <ul class="cv-contact">
            <li>{{ site.location }}</li>
            <li><a [href]="'mailto:' + site.email">{{ site.email }}</a></li>
            @for (s of links; track s.href) {
              <li><a [href]="s.href" target="_blank" rel="noopener">{{ displayUrl(s.href) }}</a></li>
            }
          </ul>
        </header>

        <section class="cv-section">
          <h2>Summary</h2>
          <p>{{ about.summary }}</p>
        </section>

        <section class="cv-section">
          <h2>Experience</h2>
          @for (job of experience; track job.company + job.start) {
            <div class="cv-item">
              <div class="cv-item__head">
                <h3>{{ job.role }}</h3>
                <span class="cv-date">{{ period(job.start, job.end) }}</span>
              </div>
              <p class="cv-org">{{ job.company }}{{ job.location ? ', ' + job.location : '' }}</p>
              <ul>
                @for (point of job.points; track $index) {
                  <li>{{ point }}</li>
                }
              </ul>
            </div>
          }
        </section>

        <section class="cv-section">
          <h2>Key projects</h2>
          <ul class="cv-projects">
            @for (p of projects; track p.slug) {
              <li>
                <strong>{{ p.title }}</strong><span class="cv-muted">{{ ' (' + p.category + ')' }}</span>: {{ p.summary }}
              </li>
            }
          </ul>
        </section>

        <section class="cv-section">
          <h2>Technical skills</h2>
          <dl class="cv-skills">
            @for (group of skills.groups; track group.title) {
              <div>
                <dt>{{ group.title }}</dt>
                <dd>{{ skillList(group.items) }}</dd>
              </div>
            }
          </dl>
        </section>

        <div class="cv-cols">
          <section class="cv-section">
            <h2>Education</h2>
            @for (e of education; track e.degree) {
              <div class="cv-item cv-item--compact">
                <div class="cv-item__head">
                  <h3>{{ e.degree }}</h3>
                  <span class="cv-date">{{ period(e.start, e.end) }}</span>
                </div>
                <p class="cv-org">{{ e.institution }}, {{ e.location }}</p>
              </div>
            }
          </section>

          <section class="cv-section">
            <h2>Training &amp; courses</h2>
            <ul class="cv-plain">
              @for (c of courses; track c.title) {
                <li>
                  {{ c.title }}
                  @if (c.provider) {
                    <span class="cv-muted">· {{ c.provider }}</span>
                  }
                </li>
              }
            </ul>
          </section>
        </div>
      </article>
    </div>
  `,
  styleUrl: './resume.page.scss',
})
export default class ResumePage {
  private readonly content = inject(ContentService);

  protected readonly site = this.content.site;
  protected readonly about = this.content.about;
  protected readonly experience = this.content.experience;
  protected readonly education = this.content.education;
  protected readonly courses = this.content.courses;
  protected readonly skills = this.content.skills;
  /** Featured projects first, then the rest. */
  protected readonly projects = [
    ...this.content.projects.filter((p) => p.featured),
    ...this.content.projects.filter((p) => !p.featured),
  ];
  protected readonly links = this.site.social.filter((s) => s.network !== 'email');

  constructor() {
    inject(SeoService).apply('Résumé', {
      description: `Résumé of ${this.site.name}: ${this.about.summary}`,
      path: 'resume',
    });
  }

  protected period(start: string | undefined, end: string | null | undefined): string {
    return formatPeriod(start, end);
  }

  protected skillList(items: { title: string }[]): string {
    return items.map((i) => i.title).join(', ');
  }

  protected displayUrl(href: string): string {
    return href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  }
}
