import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('renders the header, main landmark and footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('header nav')).not.toBeNull();
    expect(el.querySelector('main#main')).not.toBeNull();
    expect(el.querySelector('footer')?.textContent).toContain('Aaftab Ahmad Khan');
  });

  it('opens the command palette with Ctrl+K', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>('dialog.palette')!;
    // jsdom has no showModal; stub it so the open path can run.
    dialog.showModal = function () {
      this.setAttribute('open', '');
    };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    await fixture.whenStable();
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('toggles the theme', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = document.documentElement;
    const before = html.getAttribute('data-theme');
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('button[aria-label^="Switch to"]')!
      .click();
    await fixture.whenStable();
    expect(html.getAttribute('data-theme')).not.toBe(before);
  });
});
