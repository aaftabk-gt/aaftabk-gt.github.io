import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ContentService } from '../core/content.service';
import { ToastService } from '../core/toast.service';
import { SectionComponent } from '../shared/section.component';
import { RevealDirective } from '../shared/reveal.directive';
import { IconComponent, IconName } from '../shared/icon.component';

const MIN_MESSAGE = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = 'idle' | 'sending' | 'error';

function subjectFor(name: string, company: string): string {
  return `Portfolio enquiry from ${company ? `${name} (${company})` : name}`;
}

/** Builds the `mailto:` link used when no form endpoint is configured. Exported for tests. */
export function buildMailto(to: string, name: string, company: string, message: string): string {
  const body = `${message}\n\n${name}${company ? `\n${company}` : ''}`;
  return `mailto:${to}?subject=${encodeURIComponent(subjectFor(name, company))}&body=${encodeURIComponent(body)}`;
}

@Component({
  selector: 'app-contact',
  imports: [SectionComponent, RevealDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-section
      sectionId="contact"
      index="06"
      eyebrow="Contact"
      heading="Let's talk"
      lead="Hiring for infrastructure, systems or full-stack work, or have a question about something here? Send a message and I'll reply by email."
    >
      <div class="contact" appReveal>
        <div class="card primary">
          <p class="primary__label mono">Email</p>
          <a class="primary__email" [href]="'mailto:' + site.email">{{ site.email }}</a>

          <form class="form" novalidate (submit)="send($event)">
            <div class="form__row">
              <label class="field">
                <span class="field__label">Your name</span>
                <input
                  class="field__input"
                  name="name"
                  autocomplete="name"
                  required
                  [value]="name()"
                  [attr.aria-invalid]="showErrors() && !nameOk() ? 'true' : null"
                  (input)="name.set(valueOf($event))"
                />
              </label>
              @if (direct) {
                <label class="field">
                  <span class="field__label">Your email</span>
                  <input
                    class="field__input"
                    type="email"
                    name="email"
                    autocomplete="email"
                    required
                    [value]="email()"
                    [attr.aria-invalid]="showErrors() && !emailOk() ? 'true' : null"
                    (input)="email.set(valueOf($event))"
                  />
                </label>
              }
            </div>
            <label class="field">
              <span class="field__label">Company <span class="field__hint">(optional)</span></span>
              <input
                class="field__input"
                name="company"
                autocomplete="organization"
                [value]="company()"
                (input)="company.set(valueOf($event))"
              />
            </label>
            <label class="field">
              <span class="field__label">Message</span>
              <textarea
                class="field__input"
                name="message"
                rows="4"
                required
                [value]="message()"
                [attr.aria-invalid]="showErrors() && !messageOk() ? 'true' : null"
                (input)="message.set(valueOf($event))"
              ></textarea>
            </label>
            <!-- Honeypot: hidden from people, filled in by spam bots. -->
            <input
              class="form__trap"
              name="_gotcha"
              tabindex="-1"
              autocomplete="off"
              aria-hidden="true"
              (input)="trap.set(valueOf($event))"
            />

            @if (error(); as e) {
              <p class="form__error" role="alert">{{ e }}</p>
            }

            <div class="primary__actions">
              <button type="submit" class="btn btn--primary" [disabled]="status() === 'sending'">
                <app-icon name="email" [size]="18" />
                {{ status() === 'sending' ? 'Sending…' : 'Send message' }}
              </button>
              <button type="button" class="btn btn--ghost" (click)="copy()">
                <app-icon [name]="copied() ? 'check' : 'copy'" [size]="18" />
                {{ copied() ? 'Copied' : 'Copy address' }}
              </button>
            </div>
            <p class="form__note">
              {{ direct ? 'Goes straight to my inbox. Your details are only used to reply.' : 'Opens your email app with the message ready to send.' }}
            </p>
          </form>
        </div>

        <ul class="side">
          @for (link of profiles; track link.href) {
            <li>
              <a class="card side__item" [href]="link.href" target="_blank" rel="noopener">
                <app-icon [name]="link.icon" />
                <span>
                  <span class="side__label">{{ link.label }}</span>
                  <span class="side__value mono">{{ link.display }}</span>
                </span>
                <app-icon class="side__arrow" name="external" [size]="16" />
              </a>
            </li>
          }
          <li>
            <div class="card side__item">
              <app-icon name="clock" />
              <span>
                <span class="side__label">Local time · {{ city }}</span>
                <span class="side__value mono">{{ localTime() || 'UTC+3' }}</span>
              </span>
            </div>
          </li>
        </ul>
      </div>
    </app-section>
  `,
  styleUrl: './contact.component.scss',
})
export class ContactComponent {
  protected readonly site = inject(ContentService).site;
  private readonly toast = inject(ToastService);
  /** Send through the form service instead of opening the visitor's email app. */
  protected readonly direct = !!this.site.contactForm;
  protected readonly copied = signal(false);
  protected readonly localTime = signal('');
  protected readonly city = this.site.location.split(',')[0];

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly company = signal('');
  protected readonly message = signal('');
  protected readonly trap = signal('');
  protected readonly status = signal<Status>('idle');
  protected readonly showErrors = signal(false);

  protected readonly nameOk = computed(() => this.name().trim().length > 0);
  protected readonly emailOk = computed(() => !this.direct || EMAIL.test(this.email().trim()));
  protected readonly messageOk = computed(() => this.message().trim().length >= MIN_MESSAGE);

  /** The first problem to show, or `''`. */
  protected readonly error = computed(() => {
    if (this.status() === 'error') {
      return `Sorry, the message couldn't be sent. Please try again or email ${this.site.email} directly.`;
    }
    if (!this.showErrors()) return '';
    if (!this.nameOk()) return 'Please add your name.';
    if (!this.emailOk()) return 'Please add a valid email address so I can reply.';
    if (!this.messageOk()) return `Please write a short message (at least ${MIN_MESSAGE} characters).`;
    return '';
  });

  protected readonly profiles = this.site.social
    .filter((s) => s.network !== 'email')
    .map((s) => ({
      label: s.label,
      href: s.href,
      icon: s.network as IconName,
      display: s.href.replace(/^https?:\/\/(www\.)?/, ''),
    }));

  private copyTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Arriving from a project page ("Discuss a similar project") prefills the message.
    const about = inject(ActivatedRoute).snapshot.queryParamMap.get('about');
    if (about) {
      this.message.set(`Hi ${this.site.name.split(' ')[0]}, I'd like to discuss a project similar to "${about}".`);
    }

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const format = new Intl.DateTimeFormat('en-GB', {
        timeZone: this.site.timezone,
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      });
      const tick = () => this.localTime.set(format.format(new Date()));
      tick();
      const interval = setInterval(tick, 30_000);
      destroyRef.onDestroy(() => clearInterval(interval));
    });
    destroyRef.onDestroy(() => clearTimeout(this.copyTimer));
  }

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if (this.status() === 'sending') return;
    if (!this.nameOk() || !this.emailOk() || !this.messageOk()) {
      this.showErrors.set(true);
      return;
    }
    const name = this.name().trim();
    const company = this.company().trim();
    const message = this.message().trim();

    if (!this.direct) {
      this.toast.show({
        kind: 'info',
        title: 'Opening your email app…',
        text: 'Your message is ready there. Press Send to deliver it.',
      });
      window.location.href = buildMailto(this.site.email, name, company, message);
      return;
    }

    const email = this.email().trim();
    this.status.set('sending');
    try {
      const res = await fetch(this.site.contactForm, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name,
          email,
          company,
          message,
          _subject: subjectFor(name, company),
          _gotcha: this.trap(),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.status.set('idle');
      this.toast.show({
        kind: 'success',
        title: 'Message sent. Thank you!',
        text: `I'll reply to ${email}, usually within a day.`,
      });
      this.showErrors.set(false);
      this.name.set('');
      this.email.set('');
      this.company.set('');
      this.message.set('');
      form.reset();
    } catch {
      this.status.set('error');
    }
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.site.email);
      this.copied.set(true);
      this.toast.show({ kind: 'success', title: 'Email address copied' }, 3000);
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copied.set(false), 2000);
    } catch {
      window.location.href = `mailto:${this.site.email}`;
    }
  }
}
