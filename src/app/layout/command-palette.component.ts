import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injectable,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { ContentService } from '../core/content.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent, IconName } from '../shared/icon.component';
import { NAV_SECTIONS } from './nav';

/** Lets the header (or anything else) open the palette. */
@Injectable({ providedIn: 'root' })
export class CommandPaletteService {
  readonly isOpen = signal(false);
}

interface Command {
  id: string;
  group: 'Go to' | 'Actions' | 'Links' | 'Projects';
  label: string;
  icon: IconName;
  keywords: string;
  /** Hidden until the visitor types a query. */
  searchOnly?: boolean;
  run: () => void;
}

/** Keyboard-first quick navigation: Ctrl+K / ⌘K, type to filter, Enter to run. */
@Component({
  selector: 'app-command-palette',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onGlobalKey($event)' },
  template: `
    <!-- Backdrop click is a mouse shortcut; keyboard users close with Escape. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog #dialog class="palette" aria-label="Command menu" (close)="palette.isOpen.set(false)" (click)="onBackdrop($event)">
      <div class="palette__search">
        <app-icon name="search" [size]="18" />
        <input
          #input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-autocomplete="list"
          [attr.aria-activedescendant]="active()?.id ?? null"
          placeholder="Type a command or search…"
          [value]="query()"
          (input)="onInput($event)"
          (keydown)="onKey($event)"
        />
        <kbd>Esc</kbd>
      </div>
      <ul id="palette-list" class="palette__list" role="listbox" aria-label="Commands">
        @for (cmd of results(); track cmd.id; let i = $index) {
          @if (i === 0 || results()[i - 1].group !== cmd.group) {
            <li class="palette__group" role="presentation">{{ cmd.group }}</li>
          }
          <!-- Keyboard use goes through the combobox input (arrows + Enter); click is for the mouse. -->
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
          <li
            [id]="cmd.id"
            role="option"
            class="palette__item"
            [attr.aria-selected]="i === activeIndex()"
            (click)="run(cmd)"
            (mousemove)="activeIndex.set(i)"
          >
            <app-icon [name]="cmd.icon" [size]="18" />
            {{ cmd.label }}
          </li>
        } @empty {
          <li class="palette__empty" role="presentation">No results for “{{ query() }}”</li>
        }
      </ul>
      <div class="palette__foot mono">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> select</span>
      </div>
    </dialog>
  `,
  styleUrl: './command-palette.component.scss',
})
export class CommandPaletteComponent {
  protected readonly palette = inject(CommandPaletteService);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);
  private readonly site = inject(ContentService).site;
  private readonly projects = inject(ContentService).projects;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  protected readonly query = signal('');
  protected readonly activeIndex = signal(0);

  private readonly commands: Command[] = [
    ...NAV_SECTIONS.map(
      (s): Command => ({
        id: `cmd-go-${s.id}`,
        group: 'Go to',
        label: s.label,
        icon: 'hash',
        keywords: s.id,
        run: () => this.router.navigate(['/'], { fragment: s.id }),
      }),
    ),
    {
      id: 'cmd-cv',
      group: 'Actions',
      label: 'Download CV (PDF)',
      icon: 'download',
      keywords: 'resume cv pdf',
      run: () => this.downloadCv(),
    },
    {
      id: 'cmd-resume',
      group: 'Actions',
      label: 'View résumé online',
      icon: 'file',
      keywords: 'resume cv',
      run: () => this.router.navigate(['/resume']),
    },
    {
      id: 'cmd-copy-email',
      group: 'Actions',
      label: 'Copy email address',
      icon: 'copy',
      keywords: 'mail contact',
      run: () => void navigator.clipboard?.writeText(this.site.email),
    },
    {
      id: 'cmd-email',
      group: 'Actions',
      label: 'Send an email',
      icon: 'email',
      keywords: 'mail contact',
      run: () => (window.location.href = `mailto:${this.site.email}`),
    },
    {
      id: 'cmd-theme',
      group: 'Actions',
      label: 'Toggle light / dark theme',
      icon: 'moon',
      keywords: 'dark light mode appearance',
      run: () => this.theme.toggle(),
    },
    ...this.site.social
      .filter((s) => s.network !== 'email')
      .map(
        (s): Command => ({
          id: `cmd-link-${s.network}`,
          group: 'Links',
          label: `Open ${s.label}`,
          icon: s.network as IconName,
          keywords: s.href,
          run: () => window.open(s.href, '_blank', 'noopener'),
        }),
      ),
    // Projects only appear once the visitor types, to keep the default list short.
    ...this.projects.map(
      (p): Command => ({
        id: `cmd-project-${p.slug}`,
        group: 'Projects',
        label: p.title,
        icon: 'code',
        keywords: `${p.category} ${p.tags.join(' ')}`,
        searchOnly: true,
        run: () => this.router.navigate(['/projects', p.slug]),
      }),
    ),
  ];

  protected readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.commands.filter((c) => !c.searchOnly);
    return this.commands.filter((c) => `${c.label} ${c.keywords} ${c.group}`.toLowerCase().includes(q));
  });

  protected readonly active = computed(() => this.results()[this.activeIndex()]);

  private downloadCv(): void {
    const a = document.createElement('a');
    a.href = this.site.cvFile; // relative to <base href>
    a.download = '';
    a.click();
  }

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.palette.isOpen() && !dialog.open) {
        this.query.set('');
        this.activeIndex.set(0);
        dialog.showModal();
        this.input().nativeElement.focus();
      } else if (!this.palette.isOpen() && dialog.open) {
        dialog.close();
      }
    });
  }

  protected onGlobalKey(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.palette.isOpen.update((open) => !open);
    }
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(0);
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.results().length;
    if (event.key === 'ArrowDown' && count) {
      event.preventDefault();
      this.activeIndex.update((i) => (i + 1) % count);
      this.scrollActiveIntoView();
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault();
      this.activeIndex.update((i) => (i - 1 + count) % count);
      this.scrollActiveIntoView();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const cmd = this.active();
      if (cmd) this.run(cmd);
    }
  }

  protected run(cmd: Command): void {
    this.palette.isOpen.set(false);
    cmd.run();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) this.palette.isOpen.set(false);
  }

  private scrollActiveIntoView(): void {
    queueMicrotask(() => {
      const id = this.active()?.id;
      if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
    });
  }
}
