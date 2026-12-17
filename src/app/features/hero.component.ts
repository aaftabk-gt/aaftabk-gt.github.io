import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { IconComponent } from '../shared/icon.component';
import { SocialLinksComponent } from '../shared/social-links.component';

@Component({
  selector: 'app-hero',
  imports: [RouterLink, IconComponent, SocialLinksComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { id: 'home' },
  template: `
    <div class="hero__grid" aria-hidden="true"></div>
    <div class="container hero__inner">
      <div class="hero__copy">
        @if (job) {
          <p class="status">
            <span class="status-dot"></span>
            <span>Currently {{ job.role.split(' (')[0] }} at <strong>{{ shortCompany }}</strong></span>
          </p>
        }

        <h1 class="hero__name">{{ site.name }}</h1>
        <p class="hero__roles mono">
          @for (role of site.roles; track role; let last = $last) {
            <span>{{ role }}</span>
            @if (!last) {
              <span class="hero__sep" aria-hidden="true">/</span>
            }
          }
        </p>
        <p class="hero__headline">{{ site.headline }}</p>

        <div class="hero__actions">
          <a class="btn btn--primary" [href]="site.cvFile" download>
            <app-icon name="download" [size]="18" /> Download CV
            <span class="visually-hidden">(PDF)</span>
          </a>
          <a class="btn btn--ghost" routerLink="/" fragment="contact">
            Get in touch <app-icon name="arrow-right" [size]="18" />
          </a>
        </div>

        <div class="hero__meta">
          <span class="hero__location"><app-icon name="pin" [size]="16" /> {{ site.location }}</span>
          <app-social-links />
        </div>
      </div>

      <figure class="panel" aria-label="Career at a glance">
        <div class="panel__bar">
          <span class="panel__dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="panel__title mono">aaftab&#64;infra:~$ uptime --career</span>
        </div>
        <dl class="panel__stats">
          <div class="stat stat--lead">
            <dt class="stat__label">years in production IT</dt>
            <dd class="stat__value mono">{{ content.experienceYears }}+</dd>
            <dd class="stat__context mono">Saudi Arabia &amp; India</dd>
          </div>
          @for (stat of site.impact; track stat.label) {
            <div class="stat">
              <dt class="stat__label">{{ stat.label }}</dt>
              <dd class="stat__value mono">{{ stat.value }}</dd>
              <dd class="stat__context mono">{{ stat.context }}</dd>
            </div>
          }
        </dl>
        <figcaption class="panel__foot mono">
          <span class="status-dot"></span> all systems operational
        </figcaption>
      </figure>
    </div>
  `,
  styleUrl: './hero.component.scss',
})
export class HeroComponent {
  protected readonly content = inject(ContentService);
  protected readonly site = this.content.site;
  protected readonly job = this.content.currentJob;
  /** "Facility Management Company (FMCO)" → "FMCO" */
  protected readonly shortCompany = this.job?.company.match(/\(([^)]+)\)$/)?.[1] ?? this.job?.company;
}
