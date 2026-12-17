import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { IconComponent } from '../shared/icon.component';

/** Renders `ToastService` notifications at the bottom of the screen. */
@Component({
  selector: 'app-toasts',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class.toast--success]="t.kind === 'success'">
          <span class="toast__icon">
            <app-icon [name]="t.kind === 'success' ? 'check' : 'email'" [size]="18" />
          </span>
          <div class="toast__body">
            <p class="toast__title">{{ t.title }}</p>
            @if (t.text) {
              <p class="toast__text">{{ t.text }}</p>
            }
          </div>
          <button type="button" class="icon-btn toast__close" aria-label="Dismiss" (click)="toasts.dismiss(t.id)">
            <app-icon name="close" [size]="16" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .stack {
      position: fixed;
      left: 50%;
      bottom: 1.25rem;
      z-index: 80;
      display: grid;
      gap: 0.6rem;
      width: min(26rem, calc(100vw - 2rem));
      transform: translateX(-50%);
      pointer-events: none;
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 0.8rem;
      padding: 0.9rem 0.6rem 0.9rem 1rem;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-lg);
      background: var(--surface);
      box-shadow: var(--shadow-lg);
      pointer-events: auto;
      animation: toast-in 0.35s var(--ease);
    }
    .toast__icon {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      flex-shrink: 0;
      border-radius: 50%;
      background: var(--surface-2);
      color: var(--text-muted);
    }
    .toast--success .toast__icon {
      background: var(--accent-soft);
      color: var(--accent);
    }
    .toast__body {
      flex: 1;
      min-width: 0;
      padding-top: 0.15rem;
    }
    .toast__title {
      margin: 0;
      font-weight: 650;
      line-height: 1.35;
    }
    .toast__text {
      margin: 0.2rem 0 0;
      color: var(--text-muted);
      font-size: 0.875rem;
      line-height: 1.45;
    }
    .toast__close {
      width: 2rem;
      height: 2rem;
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(0.75rem) scale(0.98);
      }
    }
  `,
})
export class ToastComponent {
  protected readonly toasts = inject(ToastService);
}
