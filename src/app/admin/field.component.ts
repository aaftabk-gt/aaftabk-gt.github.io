import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { Field, ListField, ObjectField, StringsField, emptyValue } from './schema';

type Obj = Record<string, unknown>;

/**
 * Edits one value described by a schema field, recursively for objects and lists.
 * Values are never mutated: every edit emits a new value up to the parent.
 */
@Component({
  selector: 'app-admin-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let f = field();
    @switch (f.kind) {
      @case ('text') {
        <label class="f">
          <span class="f__label">{{ f.label }}{{ f.required ? '' : ' (optional)' }}</span>
          <input
            class="f__input"
            [type]="f.format === 'month' ? 'month' : 'text'"
            [value]="asText()"
            [attr.aria-invalid]="error() ? 'true' : null"
            (input)="setText(read($event))"
          />
          @if (f.hint) {
            <span class="f__hint">{{ f.hint }}</span>
          }
          @if (error(); as e) {
            <span class="f__error">{{ e }}</span>
          }
        </label>
      }
      @case ('textarea') {
        <label class="f">
          <span class="f__label">{{ f.label }}{{ f.required ? '' : ' (optional)' }}</span>
          <textarea
            class="f__input"
            rows="3"
            [value]="asText()"
            [attr.aria-invalid]="error() ? 'true' : null"
            (input)="setText(read($event))"
          ></textarea>
          @if (f.hint) {
            <span class="f__hint">{{ f.hint }}</span>
          }
          @if (error(); as e) {
            <span class="f__error">{{ e }}</span>
          }
        </label>
      }
      @case ('boolean') {
        <label class="check">
          <input type="checkbox" [checked]="!!value()" (change)="emit(checked($event) || undefined)" />
          {{ f.label }}
        </label>
      }
      @case ('select') {
        <label class="f">
          <span class="f__label">{{ f.label }}</span>
          <select class="f__input" (change)="emit(read($event))">
            @for (o of f.options; track o) {
              <option [value]="o" [selected]="o === value()">{{ o }}</option>
            }
          </select>
        </label>
      }
      @case ('end-month') {
        <div class="f">
          <span class="f__label">{{ f.label }}</span>
          <div class="row">
            <input
              class="f__input"
              type="month"
              [attr.aria-label]="f.label"
              [value]="value() ?? ''"
              [disabled]="value() === null"
              [attr.aria-invalid]="error() ? 'true' : null"
              (input)="emit(read($event))"
            />
            <label class="check">
              <input type="checkbox" [checked]="value() === null" (change)="emit(checked($event) ? null : '')" />
              Present (current role)
            </label>
          </div>
          @if (error(); as e) {
            <span class="f__error">{{ e }}</span>
          }
        </div>
      }
      @case ('strings') {
        <fieldset class="group group--strings">
          <legend class="group__title">{{ f.label }}</legend>
          @if (f.hint) {
            <p class="f__hint">{{ f.hint }}</p>
          }
          @for (s of strings(); track $index; let i = $index, last = $last) {
            <div class="row row--item">
              @if (asStrings(f).multiline) {
                <textarea
                  class="f__input"
                  rows="2"
                  [attr.aria-label]="(asStrings(f).itemLabel ?? 'item') + ' ' + (i + 1)"
                  [value]="s"
                  [attr.aria-invalid]="problem(itemPath(i)) ? 'true' : null"
                  (input)="setString(i, read($event))"
                ></textarea>
              } @else {
                <input
                  class="f__input"
                  [attr.aria-label]="(asStrings(f).itemLabel ?? 'item') + ' ' + (i + 1)"
                  [value]="s"
                  [attr.aria-invalid]="problem(itemPath(i)) ? 'true' : null"
                  (input)="setString(i, read($event))"
                />
              }
              <span class="tools">
                <button type="button" class="tool" title="Move up" [disabled]="i === 0" (click)="move(i, -1)">↑</button>
                <button type="button" class="tool" title="Move down" [disabled]="last" (click)="move(i, 1)">↓</button>
                <button type="button" class="tool tool--danger" title="Remove" (click)="remove(i, s)">✕</button>
              </span>
            </div>
          }
          <button type="button" class="add" (click)="addString()">+ Add {{ asStrings(f).itemLabel ?? 'item' }}</button>
        </fieldset>
      }
      @case ('object') {
        @if (value() === undefined) {
          <button type="button" class="add" (click)="emit(newObject())">+ Add {{ f.label.toLowerCase() }}</button>
        } @else {
          <fieldset class="group" [class.group--root]="!f.key">
            @if (f.key) {
              <legend class="group__title">
                {{ f.label }}
                @if (asObject(f).optional) {
                  <button type="button" class="tool tool--danger" (click)="emit(undefined)">Remove</button>
                }
              </legend>
            }
            @for (child of asObject(f).fields; track child.key) {
              <app-admin-field
                [field]="child"
                [value]="obj()[child.key]"
                [path]="childPath(child.label)"
                [problems]="problems()"
                (valueChange)="setChild(child.key, $event)"
              />
            }
          </fieldset>
        }
      }
      @case ('list') {
        <fieldset class="group group--list" [class.group--root]="!f.key">
          @if (f.key) {
            <legend class="group__title">{{ f.label }}</legend>
          }
          @for (item of items(); track $index; let i = $index, last = $last) {
            <details class="item" [open]="opened().has(i)" (toggle)="toggled(i, $event)">
              <summary class="item__head">
                <span class="item__title">{{ titleOf(item, i) }}</span>
                <span class="tools">
                  <button type="button" class="tool" title="Move up" [disabled]="i === 0" (click)="move(i, -1, $event)">↑</button>
                  <button type="button" class="tool" title="Move down" [disabled]="last" (click)="move(i, 1, $event)">↓</button>
                  <button type="button" class="tool tool--danger" title="Remove" (click)="remove(i, item, $event)">✕</button>
                </span>
              </summary>
              <div class="item__body">
                @for (child of asList(f).fields; track child.key) {
                  <app-admin-field
                    [field]="child"
                    [value]="item[child.key]"
                    [path]="itemChildPath(item, i, child.label)"
                    [problems]="problems()"
                    (valueChange)="setItemChild(i, child.key, $event)"
                  />
                }
              </div>
            </details>
          }
          <button type="button" class="add" (click)="addItem()">+ Add {{ asList(f).itemLabel }}</button>
        </fieldset>
      }
    }
  `,
  styleUrl: './field.component.scss',
})
export class FieldComponent {
  readonly field = input.required<Field>();
  readonly value = input<unknown>();
  /** Path used to match validation problems, e.g. `Projects › CAFM › Title`. */
  readonly path = input('');
  readonly problems = input<ReadonlyMap<string, string>>(new Map());
  readonly valueChange = output<unknown>();

  /** Indexes of expanded list items. */
  protected readonly opened = signal<ReadonlySet<number>>(new Set());

  protected readonly error = computed(() => this.problems().get(this.path()));
  protected readonly obj = computed(() => (this.value() ?? {}) as Obj);
  protected readonly items = computed(() => (this.value() ?? []) as Obj[]);
  protected readonly strings = computed(() => (this.value() ?? []) as string[]);

  // Narrowing helpers for the template (it can't narrow a union inside @switch).
  protected asStrings = (f: Field) => f as StringsField;
  protected asObject = (f: Field) => f as ObjectField;
  protected asList = (f: Field) => f as ListField;

  protected read(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  protected checked(e: Event): boolean {
    return (e.target as HTMLInputElement).checked;
  }

  protected asText(): string {
    const v = this.value();
    return typeof v === 'string' ? v : '';
  }

  protected emit(v: unknown): void {
    this.valueChange.emit(v);
  }

  /** Empty optional text is left out of the JSON entirely. */
  protected setText(v: string): void {
    const f = this.field();
    const keep = f.kind === 'text' || f.kind === 'textarea' ? f.required || f.keepEmpty : true;
    this.emit(v === '' && !keep ? undefined : v);
  }

  protected problem(path: string): string | undefined {
    return this.problems().get(path);
  }

  protected childPath(label: string): string {
    return this.path() ? `${this.path()} › ${label}` : label;
  }

  protected itemPath(i: number): string {
    return `${this.path()} › ${(this.field() as StringsField).itemLabel ?? 'item'} ${i + 1}`;
  }

  protected titleOf(item: Obj, i: number): string {
    const f = this.field() as ListField;
    return String(item[f.titleKey] ?? '').trim() || `New ${f.itemLabel} ${i + 1}`;
  }

  protected itemChildPath(item: Obj, i: number, label: string): string {
    const f = this.field() as ListField;
    const name = String(item[f.titleKey] ?? '').trim() || `${f.itemLabel} ${i + 1}`;
    return `${this.path()} › ${name} › ${label}`;
  }

  protected newObject(): unknown {
    return emptyValue({ ...(this.field() as ObjectField), optional: false });
  }

  protected setChild(key: string, v: unknown): void {
    const next = { ...this.obj() };
    if (v === undefined) delete next[key];
    else next[key] = v;
    this.emit(next);
  }

  protected setItemChild(i: number, key: string, v: unknown): void {
    const item = { ...this.items()[i] };
    if (v === undefined) delete item[key];
    else item[key] = v;
    this.emit(this.items().map((it, n) => (n === i ? item : it)));
  }

  protected setString(i: number, v: string): void {
    this.emit(this.strings().map((s, n) => (n === i ? v : s)));
  }

  protected addString(): void {
    this.emit([...this.strings(), '']);
  }

  protected addItem(): void {
    const f = this.field() as ListField;
    const fresh = emptyValue({ kind: 'object', key: '', label: '', fields: f.fields });
    this.opened.set(new Set([...this.opened(), this.items().length]));
    this.emit([...this.items(), fresh]);
  }

  protected move(i: number, by: -1 | 1, event?: Event): void {
    event?.preventDefault();
    const list = [...(this.value() as unknown[])];
    [list[i], list[i + by]] = [list[i + by], list[i]];
    this.remap((n) => (n === i ? i + by : n === i + by ? i : n));
    this.emit(list);
  }

  protected remove(i: number, item: unknown, event?: Event): void {
    event?.preventDefault();
    const hasContent = JSON.stringify(item).replace(/[\s"{}[\],:]|null|false/g, '').length > 0;
    const f = this.field();
    const what = f.kind === 'list' ? f.itemLabel : f.kind === 'strings' ? (f.itemLabel ?? 'item') : 'item';
    if (hasContent && !confirm(`Remove this ${what}? You can still discard all unsaved changes afterwards.`)) {
      return;
    }
    const list = (this.value() as unknown[]).filter((_, n) => n !== i);
    this.remap((n) => (n === i ? -1 : n > i ? n - 1 : n));
    const empty = list.length === 0 && f.kind === 'strings' && f.optional;
    this.emit(empty ? undefined : list);
  }

  protected toggled(i: number, event: Event): void {
    const open = (event.target as HTMLDetailsElement).open;
    const next = new Set(this.opened());
    if (open) next.add(i);
    else next.delete(i);
    this.opened.set(next);
  }

  /** Keeps the expanded items expanded after a move or removal. */
  private remap(to: (n: number) => number): void {
    this.opened.set(new Set([...this.opened()].map(to).filter((n) => n >= 0)));
  }
}
