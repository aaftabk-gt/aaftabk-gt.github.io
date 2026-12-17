import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Title } from '@angular/platform-browser';
import ProjectPage from './project.page';
import ResumePage from './resume.page';
import { ContentService } from '../core/content.service';

describe('pages', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('gives every project a unique slug', () => {
    const slugs = TestBed.inject(ContentService).projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('renders a project page with its context and sets the title', async () => {
    const fixture = TestBed.createComponent(ProjectPage);
    fixture.componentRef.setInput('slug', 'network-and-firewall-setup');
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('Network & Firewall Setup');
    // Matched to the FMCO job via the project's category.
    expect(el.textContent).toContain('Facility Management Company (FMCO)');
    expect(TestBed.inject(Title).getTitle()).toContain('Network & Firewall Setup');
  });

  it('shows a not-found message for an unknown project', async () => {
    const fixture = TestBed.createComponent(ProjectPage);
    fixture.componentRef.setInput('slug', 'does-not-exist');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('not found');
  });

  it('builds the résumé from the content: every job and degree', async () => {
    const fixture = TestBed.createComponent(ResumePage);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    const content = TestBed.inject(ContentService);
    for (const job of content.experience) expect(text).toContain(job.company);
    for (const e of content.education) expect(text).toContain(e.degree);
  });

  it('offers the CV PDF as a download', async () => {
    const fixture = TestBed.createComponent(ResumePage);
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a[download]');
    expect(link?.getAttribute('href')).toBe(TestBed.inject(ContentService).site.cvFile);
  });
});
