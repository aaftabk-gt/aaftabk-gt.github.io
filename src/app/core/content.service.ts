import { Injectable } from '@angular/core';
import site from '../../content/site.json';
import about from '../../content/about.json';
import skills from '../../content/skills.json';
import experience from '../../content/experience.json';
import education from '../../content/education.json';
import projects from '../../content/projects.json';
import courses from '../../content/courses.json';
import {
  AboutContent,
  Course,
  EducationItem,
  ExperienceItem,
  Project,
  SiteContent,
  SkillsContent,
} from './models';
import { monthsBetween } from './dates';

/** URL segment for a title: lower case, & → and, other symbols → hyphens. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Single source of the portfolio content. The JSON is bundled at build time and
 * checked against the interfaces in `models.ts`.
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  readonly site: SiteContent = site as SiteContent;
  readonly about: AboutContent = about as AboutContent;
  readonly skills: SkillsContent = skills;
  readonly experience: ExperienceItem[] = experience;
  readonly education: EducationItem[] = education;
  readonly projects: (Project & { slug: string })[] = (projects as Project[]).map((p) => ({
    ...p,
    slug: p.slug ?? slugify(p.title),
  }));
  readonly courses: Course[] = courses;

  projectBySlug(slug: string) {
    return this.projects.find((p) => p.slug === slug);
  }

  /** The job a project was done in, matched on its category (e.g. `FMCO`). */
  jobFor(project: Project): ExperienceItem | undefined {
    return this.experience.find((job) => job.company.includes(project.category));
  }

  /** The position with no end date. */
  readonly currentJob = this.experience.find((job) => job.end === null);

  /** Total professional experience in whole years. */
  readonly experienceYears = Math.floor(
    this.experience.reduce((sum, job) => sum + monthsBetween(job.start, job.end), 0) / 12,
  );
}
