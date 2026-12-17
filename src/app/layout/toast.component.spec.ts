import { TestBed } from '@angular/core/testing';
import { ToastComponent } from './toast.component';
import { ToastService } from '../core/toast.service';

describe('Toasts', () => {
  afterEach(() => vi.useRealTimers());

  it('shows a toast, then hides it after its duration', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ToastComponent);
    const toasts = TestBed.inject(ToastService);
    const el = fixture.nativeElement as HTMLElement;

    toasts.show({ kind: 'success', title: 'Message sent', text: 'Thanks' }, 1000);
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Message sent');

    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(el.querySelectorAll('.toast')).toHaveLength(0);
  });

  it('can be dismissed, and keeps at most three', async () => {
    const fixture = TestBed.createComponent(ToastComponent);
    const toasts = TestBed.inject(ToastService);
    for (const n of [1, 2, 3, 4]) toasts.show({ kind: 'info', title: `T${n}` }, 0);
    expect(toasts.toasts().map((t) => t.title)).toEqual(['T2', 'T3', 'T4']);

    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.toast__close')!.click();
    expect(toasts.toasts().map((t) => t.title)).toEqual(['T3', 'T4']);
  });
});
