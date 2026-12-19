import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { FieldComponent } from './field.component';
import { formatJson } from './format-json';
import { BRANCH, CONTENT_DIR, DeployState, GitHubError, GitHubService, REPO, Snapshot } from './github.service';
import { CONTENT_FILES, ContentFile, Problem, validate } from './schema';

type Values = Record<string, unknown>;

/**
 * Content admin at /admin: edits the JSON in src/content and commits it to GitHub, which
 * rebuilds and republishes the site. Rendered in the browser only and hidden from search.
 */
@Component({
  selector: 'app-admin-page',
  imports: [FieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container admin">
      <header class="top">
        <div>
          <p class="eyebrow">Admin</p>
          <h1>Content editor</h1>
        </div>
        @if (github.token()) {
          <div class="top__actions">
            <a class="btn btn--ghost btn--sm" href="/" target="_blank" rel="noopener">View site</a>
            <button type="button" class="btn btn--ghost btn--sm" (click)="signOut()">Sign out</button>
          </div>
        }
      </header>

      @if (!github.token()) {
        <section class="card signin">
          <h2>Sign in with a GitHub token</h2>
          <p>
            Changes are saved straight to your site's repository on GitHub, which republishes the site
            in about 3 minutes. Create a token that can only edit this one repository:
          </p>
          <ol>
            <li>
              Open
              <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">
                GitHub → New fine-grained token</a
              >.
            </li>
            <li>Expiration: 90 days. Repository access: <b>Only select repositories</b> → <b>{{ repo }}</b>.</li>
            <li>
              Permissions → Repository: <b>Contents: Read and write</b>, and optionally
              <b>Actions: Read-only</b> to see when the site is live again.
            </li>
            <li>Generate it, copy it, and paste it below.</li>
          </ol>
          <form class="signin__form" (submit)="signIn($event)">
            <label class="field">
              <span class="field__label">Token</span>
              <input
                class="field__input"
                type="password"
                name="token"
                autocomplete="off"
                spellcheck="false"
                placeholder="github_pat_…"
                [value]="tokenInput()"
                (input)="tokenInput.set(read($event))"
              />
            </label>
            <label class="check">
              <input type="checkbox" [checked]="remember()" (change)="remember.set(checked($event))" />
              Remember on this device (only on a device that is yours alone)
            </label>
            @if (error(); as e) {
              <p class="error" role="alert">{{ e }}</p>
            }
            <button type="submit" class="btn btn--primary" [disabled]="busy()">
              {{ busy() ? 'Checking…' : 'Sign in' }}
            </button>
          </form>
          <p class="note">
            The token stays in this browser and is sent only to GitHub. Never share it, and revoke it on
            GitHub if this device is lost.
          </p>
        </section>
      } @else if (!snapshot()) {
        <section class="card state">
          @if (error(); as e) {
            <p class="error" role="alert">{{ e }}</p>
            <button type="button" class="btn btn--primary btn--sm" (click)="load()">Try again</button>
          } @else {
            <p>Loading your content from GitHub…</p>
          }
        </section>
      } @else {
        <div class="layout">
          <nav class="tabs" aria-label="Content sections">
            @for (f of files; track f.id) {
              <button
                type="button"
                class="tab"
                [attr.aria-current]="f.id === activeId() ? 'page' : null"
                (click)="activeId.set(f.id)"
              >
                {{ f.title }}
                @if (dirty().has(f.id)) {
                  <span class="tab__dot" title="Unsaved changes"></span>
                }
              </button>
            }
          </nav>

          <section class="panel">
            @let f = active();
            <h2 class="panel__title">{{ f.title }}</h2>
            <p class="panel__desc">{{ f.description }}</p>
            @if (f.onCv) {
              <p class="cv-note">
                This also appears in your CV PDF, which the editor can't rebuild. Keep your CV in step
                (update cv/resume.tex and run "npm run cv", or ask Claude).
              </p>
            }
            <app-admin-field
              [field]="f.root"
              [value]="values()[f.id]"
              [path]="f.title"
              [problems]="shownProblems()"
              (valueChange)="update(f.id, $event)"
            />
          </section>
        </div>

        <div class="bar" [class.bar--active]="dirty().size || deploy()" aria-live="polite">
          @if (dirty().size) {
            <div class="bar__text">
              <b>{{ dirty().size }} {{ dirty().size === 1 ? 'section' : 'sections' }} changed</b>
              @if (saveError(); as e) {
                <span class="error" role="alert">Not saved: {{ e }}</span>
              } @else if (showProblems() && problems().length) {
                <span class="error">
                  Fix {{ problems().length }} {{ problems().length === 1 ? 'problem' : 'problems' }} first:
                  {{ problems()[0].path }}: {{ problems()[0].message }}
                </span>
              } @else {
                <span>Saving publishes the site in about 3 minutes.</span>
              }
            </div>
            <button type="button" class="btn btn--ghost btn--sm" [disabled]="busy()" (click)="discard()">
              Discard
            </button>
            <button type="button" class="btn btn--primary btn--sm" [disabled]="busy()" (click)="save()">
              {{ busy() ? 'Saving…' : 'Save & publish' }}
            </button>
          } @else if (deploy(); as d) {
            <div class="bar__text">
              <b>{{ deployText[d] }}</b>
              @if (d === 'failed' || d === 'unknown') {
                <a [href]="actionsUrl" target="_blank" rel="noopener">See the deploy on GitHub</a>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './admin.page.scss',
})
export default class AdminPage {
  protected readonly github = inject(GitHubService);

  protected readonly repo = REPO;
  protected readonly actionsUrl = `https://github.com/${REPO}/actions`;
  protected readonly files = CONTENT_FILES;
  protected readonly deployText: Record<DeployState, string> = {
    queued: 'Saved. Publishing will start shortly…',
    building: 'Saved. Publishing the site…',
    live: 'Saved and live on the site.',
    failed: 'Saved, but publishing failed.',
    unknown: 'Saved. The site will update in about 3 minutes.',
  };

  protected readonly tokenInput = signal('');
  protected readonly remember = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly snapshot = signal<Snapshot | null>(null);
  /** The text of each file as on GitHub, by section id. */
  private readonly baseline = signal<Record<string, string>>({});
  protected readonly values = signal<Values>({});
  protected readonly activeId = signal(CONTENT_FILES[0].id);
  protected readonly showProblems = signal(false);
  protected readonly deploy = signal<DeployState | null>(null);
  protected readonly saveError = signal('');

  protected readonly active = computed(() => this.files.find((f) => f.id === this.activeId())!);

  protected readonly dirty = computed(() => {
    const base = this.baseline();
    const vals = this.values();
    return new Set(this.files.filter((f) => formatJson(vals[f.id]) !== base[f.id]).map((f) => f.id));
  });

  protected readonly problems = computed<Problem[]>(() =>
    this.files.flatMap((f) => (this.values()[f.id] === undefined ? [] : validate(f, this.values()[f.id]))),
  );

  protected readonly shownProblems = computed(
    () => new Map(this.showProblems() ? this.problems().map((p) => [p.path, p.message]) : []),
  );

  private pollTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    const title = inject(Title);
    const meta = inject(Meta);
    title.setTitle('Content admin');
    meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });

    const onLeave = (e: BeforeUnloadEvent) => {
      if (this.dirty().size) e.preventDefault();
    };
    window.addEventListener('beforeunload', onLeave);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('beforeunload', onLeave);
      clearTimeout(this.pollTimer);
      meta.removeTag('name="robots"');
    });

    // Load the content as soon as there is a token (on arrival, or right after signing in).
    effect(() => {
      if (this.github.token() && !this.snapshot()) void this.load();
    });
  }

  protected read(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected checked(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  protected async signIn(event: Event): Promise<void> {
    event.preventDefault();
    const token = this.tokenInput().trim();
    if (!token) {
      this.error.set('Paste your token first.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      await this.github.signIn(token, this.remember());
      this.tokenInput.set('');
    } catch (e) {
      this.error.set(message(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected signOut(): void {
    if (this.dirty().size && !confirm('You have unsaved changes. Sign out and lose them?')) return;
    this.github.signOut();
    this.snapshot.set(null);
    this.values.set({});
    this.error.set('');
  }

  async load(): Promise<void> {
    this.error.set('');
    try {
      this.apply(await this.github.load());
    } catch (e) {
      if (e instanceof GitHubError && e.status === 401) this.github.signOut();
      this.error.set(message(e));
    }
  }

  protected update(id: string, value: unknown): void {
    this.values.update((v) => ({ ...v, [id]: value }));
  }

  protected discard(): void {
    if (!confirm('Discard all unsaved changes?')) return;
    const snap = this.snapshot();
    if (snap) this.apply(snap);
  }

  protected async save(): Promise<void> {
    const snap = this.snapshot();
    if (!snap) return;
    if (this.problems().length) {
      this.showProblems.set(true);
      const first = this.problems()[0];
      const file = this.files.find((f) => first.path.startsWith(f.title));
      if (file) this.activeId.set(file.id);
      return;
    }
    const changed = this.files.filter((f) => this.dirty().has(f.id));
    this.busy.set(true);
    this.saveError.set('');
    try {
      const commit = await this.github.commit(
        snap,
        changed.map((f) => ({ path: pathOf(f), text: formatJson(this.values()[f.id]) })),
        `Update ${changed.map((f) => f.title.toLowerCase()).join(', ')} (content editor)`,
      );
      this.apply(await this.github.load());
      this.showProblems.set(false);
      this.watchDeploy(commit);
    } catch (e) {
      this.saveError.set(message(e));
    } finally {
      this.busy.set(false);
    }
  }

  /** Uses a freshly loaded snapshot as the new starting point for editing. */
  private apply(snap: Snapshot): void {
    const baseline: Record<string, string> = {};
    const values: Values = {};
    for (const f of this.files) {
      const remote = snap.files.get(pathOf(f));
      if (!remote) {
        throw new GitHubError(`${f.file} is missing from ${CONTENT_DIR} on the ${BRANCH} branch.`);
      }
      baseline[f.id] = formatJson(JSON.parse(remote.text));
      values[f.id] = JSON.parse(remote.text);
    }
    this.snapshot.set(snap);
    this.baseline.set(baseline);
    this.values.set(values);
  }

  /** Polls the GitHub Actions run for the commit until it finishes (or 10 minutes pass). */
  private watchDeploy(commit: string, started = Date.now()): void {
    clearTimeout(this.pollTimer);
    this.deploy.set('queued');
    const tick = async () => {
      const state = await this.github.deployState(commit);
      this.deploy.set(state);
      if ((state === 'queued' || state === 'building') && Date.now() - started < 10 * 60_000) {
        this.pollTimer = setTimeout(tick, 10_000);
      }
    };
    this.pollTimer = setTimeout(tick, 5_000);
  }
}

function pathOf(f: ContentFile): string {
  return `${CONTENT_DIR}/${f.file}`;
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong. Try again.';
}
