import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import AdminPage from './admin.page';
import { FieldComponent } from './field.component';
import { formatJson } from './format-json';
import { GitHubService, Snapshot, decodeBase64 } from './github.service';
import { CONTENT_FILES, ListField, validate } from './schema';
import site from '../../content/site.json';
import about from '../../content/about.json';
import experience from '../../content/experience.json';
import projects from '../../content/projects.json';
import skills from '../../content/skills.json';
import education from '../../content/education.json';
import courses from '../../content/courses.json';

const CONTENT: Record<string, unknown> = { site, about, experience, projects, skills, education, courses };
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('content schema', () => {
  it('covers every content file, and the current content passes every check', () => {
    expect(CONTENT_FILES.map((f) => f.id).sort()).toEqual(Object.keys(CONTENT).sort());
    for (const f of CONTENT_FILES) expect(validate(f, CONTENT[f.id]), f.file).toEqual([]);
  });

  it('catches missing fields, bad dates and links, and duplicate project pages', () => {
    const file = (id: string) => CONTENT_FILES.find((f) => f.id === id)!;

    const jobs = clone(experience);
    jobs[0].role = ' ';
    jobs[1].start = '2025/11';
    expect(validate(file('experience'), jobs).map((p) => p.message)).toEqual([
      'Required.',
      'Use the format YYYY-MM, e.g. 2024-05.',
    ]);

    const s = clone(site);
    s.social[0].href = 'linkedin.com/in/x';
    s.timezone = 'Mars/Olympus';
    expect(validate(file('site'), s).map((p) => p.path)).toEqual([
      'Site & contact › Time zone',
      'Site & contact › Social links › LinkedIn › Link',
    ]);

    const p = clone(projects);
    p[1].title = p[0].title;
    expect(validate(file('projects'), p)[0].message).toContain('same page address');
  });
});

describe('formatJson', () => {
  it('keeps short simple arrays and objects on one line and expands the rest', () => {
    expect(formatJson({ tags: ['a', 'b'], link: { label: 'x', href: 'y' }, empty: [] })).toBe(
      '{\n  "tags": ["a", "b"],\n  "link": { "label": "x", "href": "y" },\n  "empty": []\n}\n',
    );
    const long = { points: ['x'.repeat(60), 'y'.repeat(60)] };
    expect(formatJson(long)).toBe(`{\n  "points": [\n    "${'x'.repeat(60)}",\n    "${'y'.repeat(60)}"\n  ]\n}\n`);
  });

  it('is stable: formatting formatted content changes nothing', () => {
    for (const value of Object.values(CONTENT)) {
      const once = formatJson(value);
      expect(formatJson(JSON.parse(once))).toBe(once);
    }
  });
});

describe('GitHubService', () => {
  const ok = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
  let service: GitHubService;
  let calls: { url: string; method: string; body?: unknown }[];

  function mockGitHub(routes: (url: string, method: string) => unknown) {
    calls = [];
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init: RequestInit) => {
        const method = init.method ?? 'GET';
        calls.push({ url, method, body: init.body ? JSON.parse(String(init.body)) : undefined });
        return ok(routes(url, method));
      }),
    );
  }

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    service = TestBed.inject(GitHubService);
    service.token.set('test-token');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('decodes base64 file contents as UTF-8', () => {
    expect(decodeBase64(btoa(String.fromCharCode(...new TextEncoder().encode('Résumé · ✓'))))).toBe(
      'Résumé · ✓',
    );
  });

  it('only keeps a token that can write to the repository', async () => {
    mockGitHub(() => ({ permissions: { push: false } }));
    await expect(service.signIn('read-only', false)).rejects.toThrow('not change it');

    mockGitHub(() => ({ permissions: { push: true } }));
    await service.signIn('good', false);
    expect(service.token()).toBe('good');
    expect(sessionStorage.getItem('admin.github-token')).toBe('good');
    expect(localStorage.getItem('admin.github-token')).toBeNull();
  });

  const base: Snapshot = {
    commit: 'c1',
    files: new Map([['src/content/courses.json', { path: 'src/content/courses.json', sha: 'b1', text: '[]\n' }]]),
  };

  it('commits all changes as one commit on top of the latest branch head', async () => {
    mockGitHub((url, method) => {
      if (url.endsWith('/git/ref/heads/main')) return { object: { sha: 'c1' } };
      if (url.endsWith('/git/commits/c1')) return { tree: { sha: 't1' } };
      if (url.endsWith('/git/trees') && method === 'POST') return { sha: 't2' };
      if (url.endsWith('/git/commits') && method === 'POST') return { sha: 'c2' };
      return {};
    });
    const sha = await service.commit(base, [{ path: 'src/content/courses.json', text: '[1]\n' }], 'msg');

    expect(sha).toBe('c2');
    expect(calls.find((c) => c.url.endsWith('/git/trees'))?.body).toEqual({
      base_tree: 't1',
      tree: [{ path: 'src/content/courses.json', mode: '100644', type: 'blob', content: '[1]\n' }],
    });
    expect(calls.find((c) => c.method === 'POST' && c.url.endsWith('/git/commits'))?.body).toMatchObject({
      parents: ['c1'],
    });
    expect(calls.at(-1)).toMatchObject({ method: 'PATCH', body: { sha: 'c2', force: false } });
  });

  it('refuses to overwrite a file that changed on GitHub since it was loaded', async () => {
    mockGitHub((url) => {
      if (url.endsWith('/git/ref/heads/main')) return { object: { sha: 'c9' } };
      if (url.includes('/git/trees/c9')) {
        return { tree: [{ path: 'src/content/courses.json', type: 'blob', sha: 'b-newer' }] };
      }
      return {};
    });
    await expect(
      service.commit(base, [{ path: 'src/content/courses.json', text: '[1]\n' }], 'msg'),
    ).rejects.toThrow('changed on GitHub');
    expect(calls.some((c) => c.method !== 'GET')).toBe(false);
  });
});

describe('FieldComponent', () => {
  const courseList = CONTENT_FILES.find((f) => f.id === 'courses')!.root as ListField;

  it('edits a list item and leaves an emptied optional field out of the JSON', async () => {
    const fixture = TestBed.createComponent(FieldComponent);
    fixture.componentRef.setInput('field', courseList);
    fixture.componentRef.setInput('value', [{ title: 'CCNA', provider: 'Udemy' }]);
    const emitted: unknown[] = [];
    fixture.componentInstance.valueChange.subscribe((v) => emitted.push(v));
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLElement>('summary')!.click();
    await fixture.whenStable();
    const [title, provider] = el.querySelectorAll<HTMLInputElement>('.item__body input');

    title.value = 'CCNA, CCNP';
    title.dispatchEvent(new Event('input'));
    provider.value = '';
    provider.dispatchEvent(new Event('input'));

    expect(emitted).toEqual([[{ title: 'CCNA, CCNP', provider: 'Udemy' }], [{ title: 'CCNA' }]]);
  });

  it('adds a new item with its required fields', async () => {
    const fixture = TestBed.createComponent(FieldComponent);
    fixture.componentRef.setInput('field', courseList);
    fixture.componentRef.setInput('value', []);
    let last: unknown;
    fixture.componentInstance.valueChange.subscribe((v) => (last = v));
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.add')!.click();
    expect(last).toEqual([{ title: '' }]);
  });
});

describe('AdminPage', () => {
  const snapshot = (): Snapshot => {
    const files = new Map(
      CONTENT_FILES.map((f) => {
        const path = `src/content/${f.file}`;
        return [path, { path, sha: f.id, text: formatJson(CONTENT[f.id]) }] as const;
      }),
    );
    return { commit: 'c1', files };
  };

  function setup(token: string | null) {
    const github = {
      token: signal(token),
      load: vi.fn(() => Promise.resolve(snapshot())),
      commit: vi.fn(() => Promise.resolve('c2')),
      deployState: vi.fn(() => Promise.resolve('live')),
      signIn: vi.fn(),
      signOut: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [{ provide: GitHubService, useValue: github }] });
    return github;
  }

  async function render() {
    const fixture = TestBed.createComponent(AdminPage);
    await fixture.whenStable();
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('asks for a token when signed out', async () => {
    setup(null);
    const { el } = await render();
    expect(el.querySelector('input[name="token"]')).not.toBeNull();
    expect(el.textContent).toContain('Contents: Read and write');
  });

  it('loads the content, tracks changes, and saves only the changed file', async () => {
    const github = setup('t');
    const { fixture, el } = await render();
    expect(github.load).toHaveBeenCalled();

    const tabs = [...el.querySelectorAll<HTMLButtonElement>('.tab')];
    expect(tabs.map((t) => t.textContent?.trim())).toEqual(CONTENT_FILES.map((f) => f.title));

    tabs.find((t) => t.textContent?.includes('Courses'))!.click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.add')!.click();
    await fixture.whenStable();
    const input = el.querySelectorAll<HTMLInputElement>('.item[open] input')[0];
    input.value = 'Kubernetes Administration';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(el.querySelector('.bar')?.textContent).toContain('1 section changed');
    el.querySelector<HTMLButtonElement>('.bar .btn--primary')!.click();
    await fixture.whenStable();

    expect(github.commit).toHaveBeenCalledOnce();
    const [, changes, message] = github.commit.mock.calls[0] as unknown as [
      Snapshot,
      { path: string; text: string }[],
      string,
    ];
    expect(changes.map((c) => c.path)).toEqual(['src/content/courses.json']);
    expect(JSON.parse(changes[0].text).at(-1)).toEqual({ title: 'Kubernetes Administration' });
    expect(message).toBe('Update courses (content editor)');
  });

  it('blocks saving while there are problems, and shows them', async () => {
    const github = setup('t');
    const { fixture, el } = await render();
    [...el.querySelectorAll<HTMLButtonElement>('.tab')].find((t) => t.textContent?.includes('Courses'))!.click();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.add')!.click(); // new course with an empty title
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('.bar .btn--primary')!.click();
    await fixture.whenStable();

    expect(github.commit).not.toHaveBeenCalled();
    expect(el.querySelector('.bar')?.textContent).toContain('Required.');
    expect(el.querySelector('.f__error')?.textContent).toBe('Required.');
  });
});
