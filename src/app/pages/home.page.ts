import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SeoService } from '../core/seo.service';
import { HeroComponent } from '../features/hero.component';
import { AboutComponent } from '../features/about.component';
import { ExperienceComponent } from '../features/experience.component';
import { ProjectsComponent } from '../features/projects.component';
import { SkillsComponent } from '../features/skills.component';
import { EducationComponent } from '../features/education.component';
import { ContactComponent } from '../features/contact.component';

/** Section order follows how a hiring manager reads: who, what, proof, detail, contact. */
@Component({
  selector: 'app-home-page',
  imports: [
    HeroComponent,
    AboutComponent,
    ExperienceComponent,
    ProjectsComponent,
    SkillsComponent,
    EducationComponent,
    ContactComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-hero />
    <app-about />
    <app-experience />
    <app-projects />
    <app-skills />
    <app-education />
    <app-contact />
  `,
})
export default class HomePage {
  constructor() {
    inject(SeoService).apply();
  }
}
