import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  kind: 'success' | 'info';
  title: string;
  text?: string;
}

/** Short-lived notifications, shown by `ToastComponent` and announced to screen readers. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly items = signal<Toast[]>([]);
  readonly toasts = this.items.asReadonly();
  private lastId = 0;

  /** Shows a toast and hides it after `duration` ms (never, if 0). At most three are kept. */
  show(toast: Omit<Toast, 'id'>, duration = 6000): number {
    const id = ++this.lastId;
    this.items.update((list) => [...list.slice(-2), { ...toast, id }]);
    if (duration) setTimeout(() => this.dismiss(id), duration);
    return id;
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((t) => t.id !== id));
  }
}
