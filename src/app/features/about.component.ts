import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContentService } from '../core/content.service';
import { SectionComponent } from '../shared/section.component';
import { RevealDirective } from '../shared/reveal.directive';
import { IconComponent } from '../shared/icon.component';

@Component({
  selector: 'app-about',
  imports: [SectionComponent, RevealDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section sectionId="about" index="01" eyebrow="About" heading="Infrastructure first, with a developer's toolkit">
      <div class="intro" [class.intro--photo]="!!site.photo">
        @if (site.photo; as photo) {
          <figure class="portrait" appReveal>
            <img
              [src]="photo.src"
              [srcset]="photo.srcSmall + ' 480w, ' + photo.src + ' 960w'"
              sizes="(min-width: 900px) 22rem, 90vw"
              width="960"
              height="1200"
              [alt]="photo.alt"
              loading="lazy"
              decoding="async"
            />
            <figcaption class="portrait__caption mono">
              <app-icon name="pin" [size]="14" /> {{ site.location }}
            </figcaption>
          </figure>
        }
        <div class="intro__text" appReveal [revealDelay]="90">
          @for (p of about.paragraphs; track $index) {
            <p>{{ p }}</p>
          }
          <dl class="facts">
            <div>
              <dt class="mono">Experience</dt>
              <dd>{{ years }}+ years</dd>
            </div>
            <div>
              <dt class="mono">Currently</dt>
              <dd>{{ currentJob?.company }}</dd>
            </div>
            <div>
              <dt class="mono">Based in</dt>
              <dd>{{ city }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <ul class="pillars">
        @for (pillar of about.pillars; track pillar.title; let i = $index) {
          <li class="card pillar" appReveal [revealDelay]="i * 90">
            <span class="pillar__icon"><app-icon [name]="pillar.icon" [size]="22" /></span>
            <h3 class="pillar__title">{{ pillar.title }}</h3>
            <p class="pillar__text">{{ pillar.text }}</p>
            <ul class="tags" aria-label="Key tools">
              @for (tool of pillar.tools; track tool) {
                <li class="tag">{{ tool }}</li>
              }
            </ul>
          </li>
        }
      </ul>
    </app-section>
  `,
  styles: `
    .intro {
      display: grid;
      gap: 2.5rem 4rem;
      align-items: center;
      margin-bottom: 3.5rem;
    }
    @media (min-width: 900px) {
      .intro--photo {
        grid-template-columns: 22rem 1fr;
      }
    }
    .intro__text {
      display: grid;
      gap: 1.25rem;
      max-width: 40rem;
    }
    .intro p {
      margin: 0;
      color: var(--text-muted);
      font-size: 1.05rem;
    }
    .intro p:first-child::first-line {
      color: var(--text);
    }
    .portrait {
      position: relative;
      margin: 0;
      max-width: 22rem;
      border-radius: calc(var(--radius) * 2);
      overflow: hidden;
      border: 1px solid var(--border);
      box-shadow: var(--shadow-lg);
      background: var(--surface-2);
    }
    .portrait::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgb(0 0 0 / 0.55), transparent 35%);
      pointer-events: none;
    }
    .portrait img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 4 / 5;
      object-fit: cover;
    }
    .portrait__caption {
      position: absolute;
      left: 1rem;
      bottom: 0.9rem;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
      color: #fff;
    }
    .facts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 1rem;
      margin: 0.5rem 0 0;
      padding-top: 1.25rem;
      border-top: 1px solid var(--border);
    }
    .facts dt {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-faint);
    }
    .facts dd {
      margin: 0.25rem 0 0;
      font-weight: 600;
    }
    .pillars {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
      gap: 1.25rem;
    }
    .pillar {
      display: flex;
      flex-direction: column;
      padding: 1.75rem;
      transition:
        border-color 0.25s,
        transform 0.25s var(--ease);
    }
    .pillar:hover {
      border-color: var(--border-strong);
      transform: translateY(-3px);
    }
    .pillar__icon {
      display: inline-grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: var(--radius);
      background: var(--accent-soft);
      color: var(--accent);
    }
    .pillar__title {
      font-size: 1.15rem;
      margin: 1.25rem 0 0;
    }
    .pillar__text {
      color: var(--text-muted);
      font-size: 0.95rem;
      margin: 0.6rem 0 1.25rem;
      flex: 1;
    }
  `,
})
export class AboutComponent {
  private readonly content = inject(ContentService);
  protected readonly about = this.content.about;
  protected readonly site = this.content.site;
  protected readonly years = this.content.experienceYears;
  protected readonly currentJob = this.content.currentJob;
  /** "Umluj, Tabuk Province, Saudi Arabia" → "Umluj, Saudi Arabia". */
  protected readonly city = (() => {
    const parts = this.site.location.split(',').map((s) => s.trim());
    return parts.length > 2 ? `${parts[0]}, ${parts[parts.length - 1]}` : this.site.location;
  })();
}
