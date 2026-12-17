import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectsComponent } from './projects.component';
import { ContentService } from '../core/content.service';

describe('ProjectsComponent', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('links every project card to its own page', async () => {
    const { el } = await render();
    const hrefs = [...el.querySelectorAll<HTMLAnchorElement>('a.stretched')].map((a) => a.getAttribute('href'));
    expect(hrefs).toHaveLength(projects().length);
    expect(hrefs).toContain('/projects/amu-intranet-portal');
  });

  async function render() {
    const fixture = TestBed.createComponent(ProjectsComponent);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const text = (nodes: NodeListOf<Element>) => [...nodes].map((n) => n.textContent?.trim());
  const projects = () => TestBed.inject(ContentService).projects;

  it('shows featured projects as case studies, in content order', async () => {
    const { el } = await render();
    expect(text(el.querySelectorAll('.feature__title'))).toEqual(
      projects()
        .filter((p) => p.featured)
        .map((p) => p.title),
    );
  });

  it('lists every other project once', async () => {
    const { el } = await render();
    expect(text(el.querySelectorAll('.project__title'))).toEqual(
      projects()
        .filter((p) => !p.featured)
        .map((p) => p.title),
    );
  });

  it('filters the other projects by organisation', async () => {
    const { fixture, el } = await render();
    const amu = [...el.querySelectorAll<HTMLButtonElement>('.segmented__btn')].find((b) =>
      b.textContent?.includes('AMU'),
    )!;
    amu.click();
    await fixture.whenStable();

    const expected = projects()
      .filter((p) => !p.featured && p.category === 'Aligarh Muslim University')
      .map((p) => p.title);
    expect(text(el.querySelectorAll('.project__title'))).toEqual(expected);
    expect(amu.getAttribute('aria-pressed')).toBe('true');
  });
});
