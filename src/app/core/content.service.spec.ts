import { TestBed } from '@angular/core/testing';
import { ContentService } from './content.service';
import { formatPeriod } from './dates';

describe('ContentService', () => {
  const content = () => TestBed.inject(ContentService);

  it('has well-formed dates everywhere (throws on bad YYYY-MM)', () => {
    for (const job of content().experience) formatPeriod(job.start, job.end);
    for (const item of content().education) formatPeriod(item.start, item.end);
  });

  it('dates every job, so the experience total is accurate', () => {
    for (const job of content().experience) expect(job.start).toBeTruthy();
  });

  it('has exactly one current position', () => {
    expect(content().experience.filter((job) => job.end === null).length).toBe(1);
  });

  it('has no leftover placeholder text or broken encoding', () => {
    const text = JSON.stringify(content());
    expect(text).not.toMatch(/20XX|20YY|lorem|â€|Â·/i);
  });

  it('has unique project and course titles', () => {
    const projects = content().projects.map((p) => p.title);
    const courses = content().courses.map((c) => c.title);
    expect(new Set(projects).size).toBe(projects.length);
    expect(new Set(courses).size).toBe(courses.length);
  });

  it('gives every link a URL', () => {
    for (const p of content().projects) for (const l of p.links) expect(l.href).toMatch(/^https?:/);
    for (const s of content().site.social) expect(s.href).toMatch(/^(https?|mailto):/);
  });
});
