import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './layout/header.component';
import { FooterComponent } from './layout/footer.component';
import { ScrollExtrasComponent } from './layout/scroll-extras.component';
import { CommandPaletteComponent } from './layout/command-palette.component';
import { ToastComponent } from './layout/toast.component';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    ScrollExtrasComponent,
    CommandPaletteComponent,
    ToastComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-scroll-extras />
    <app-header />
    <main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <app-footer />
    <app-command-palette />
    <app-toasts />
  `,
})
export class App {
  constructor() {
    // Instantiate early so the theme attribute is kept in sync from the start.
    inject(ThemeService);
  }
}
