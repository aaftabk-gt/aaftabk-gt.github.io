import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContentService } from '../core/content.service';
import { ScrollSpyService } from '../core/scroll-spy.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent } from '../shared/icon.component';
import { MonogramComponent } from '../shared/monogram.component';
import { CommandPaletteService } from './command-palette.component';
import { NAV_SECTIONS } from './nav';

@Component({
  selector: 'app-header',
  imports: [RouterLink, IconComponent, MonogramComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'menuOpen.set(false)',
    '(window:scroll)': 'onScroll()',
  },
  template: `
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="header" [class.header--scrolled]="scrolled()">
      <nav class="container header__inner" aria-label="Main">
        <a class="brand" routerLink="/" fragment="home" (click)="menuOpen.set(false)">
          <app-monogram [size]="32" />
          <span class="brand__name">{{ site.name }}</span>
        </a>

        <ul id="nav-menu" class="menu" [class.menu--open]="menuOpen()">
          @for (section of sections; track section.id) {
            <li>
              <a
                class="menu__link"
                routerLink="/"
                [fragment]="section.id"
                [attr.aria-current]="spy.active() === section.id ? 'true' : null"
                (click)="menuOpen.set(false)"
                >{{ section.label }}</a
              >
            </li>
          }
          <li class="menu__cta">
            <a class="btn btn--primary btn--sm" [href]="site.cvFile" download (click)="menuOpen.set(false)">
              <app-icon name="download" [size]="16" /> CV <span class="visually-hidden">(PDF)</span>
            </a>
          </li>
        </ul>

        <div class="header__actions">
          <button
            type="button"
            class="kbar"
            (click)="palette.isOpen.set(true)"
            aria-label="Open command menu"
            aria-keyshortcuts="Control+K Meta+K"
          >
            <app-icon name="search" [size]="15" />
            <kbd>{{ isMac() ? '⌘' : 'Ctrl' }}</kbd><kbd>K</kbd>
          </button>
          <button
            type="button"
            class="icon-btn"
            (click)="theme.toggle()"
            [attr.aria-label]="theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          >
            <app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" [size]="18" />
          </button>
          <button
            type="button"
            class="icon-btn menu-toggle"
            aria-controls="nav-menu"
            [attr.aria-expanded]="menuOpen()"
            [attr.aria-label]="menuOpen() ? 'Close menu' : 'Open menu'"
            (click)="menuOpen.set(!menuOpen())"
          >
            <app-icon [name]="menuOpen() ? 'close' : 'menu'" />
          </button>
        </div>
      </nav>
    </header>
  `,
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  protected readonly site = inject(ContentService).site;
  protected readonly spy = inject(ScrollSpyService);
  protected readonly theme = inject(ThemeService);
  protected readonly palette = inject(CommandPaletteService);
  protected readonly sections = NAV_SECTIONS;
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);
  protected readonly isMac = signal(false);

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  constructor() {
    afterNextRender(() => {
      this.isMac.set(/Mac|iPhone|iPad/.test(navigator.platform));
      this.onScroll();
    });
  }

  protected onScroll(): void {
    if (this.isBrowser) this.scrolled.set(window.scrollY > 8);
  }
}
