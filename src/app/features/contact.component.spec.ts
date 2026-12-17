import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { ContactComponent, buildMailto } from './contact.component';
import { ContentService } from '../core/content.service';
import { ToastService } from '../core/toast.service';

describe('ContactComponent', () => {
  function setup(query: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
      ],
    });
  }

  async function render() {
    const fixture = TestBed.createComponent(ContactComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const fill = (name: string, value: string) => {
      const field = el.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    return { fixture, el, fill, submit };
  }

  it('asks for a name and message instead of sending an empty message', async () => {
    setup();
    const { el, submit } = await render();
    await submit();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('name');
    expect(el.querySelector('input[name="name"]')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('prefills the message when coming from a project page', async () => {
    setup({ about: 'AMU Intranet Portal' });
    const { el } = await render();
    expect(el.querySelector<HTMLTextAreaElement>('textarea')!.value).toContain('"AMU Intranet Portal"');
  });

  it('builds an encoded mailto link with subject and signature', () => {
    const href = buildMailto('me@example.com', 'Sara', 'Acme & Co', 'Hello there, are you free?');
    expect(href.startsWith('mailto:me@example.com?subject=')).toBe(true);
    const params = new URLSearchParams(href.split('?')[1]);
    expect(params.get('subject')).toBe('Portfolio enquiry from Sara (Acme & Co)');
    expect(params.get('body')).toBe('Hello there, are you free?\n\nSara\nAcme & Co');
  });

  describe('with a form endpoint (sends straight to the inbox)', () => {
    const endpoint = 'https://formspree.io/f/test123';
    let original: string;

    beforeEach(() => {
      setup();
      const site = TestBed.inject(ContentService).site;
      original = site.contactForm;
      site.contactForm = endpoint;
    });

    afterEach(() => {
      TestBed.inject(ContentService).site.contactForm = original;
      vi.unstubAllGlobals();
    });

    async function fillValid() {
      const r = await render();
      r.fill('name', 'Sara');
      r.fill('email', 'sara@example.com');
      r.fill('company', 'Acme');
      r.fill('message', 'We have a VMware role open, can we talk?');
      return r;
    }

    it('requires a valid reply address', async () => {
      const { el, fill, submit } = await fillValid();
      fill('email', 'not-an-email');
      await submit();
      expect(el.querySelector('[role="alert"]')?.textContent).toContain('valid email');
    });

    it('posts the message as JSON, confirms with a toast and clears the form', async () => {
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
      vi.stubGlobal('fetch', fetchMock);
      const { el, submit } = await fillValid();
      await submit();

      expect(fetchMock).toHaveBeenCalledOnce();
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe(endpoint);
      expect(JSON.parse(init.body)).toMatchObject({
        name: 'Sara',
        email: 'sara@example.com',
        company: 'Acme',
        _subject: 'Portfolio enquiry from Sara (Acme)',
        _gotcha: '',
      });
      const [toast] = TestBed.inject(ToastService).toasts();
      expect(toast).toMatchObject({ kind: 'success', title: 'Message sent. Thank you!' });
      expect(toast.text).toContain('sara@example.com');
      expect(el.querySelector<HTMLTextAreaElement>('textarea')!.value).toBe('');
    });

    it('keeps the message and offers the email address when sending fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
      const { el, submit } = await fillValid();
      await submit();

      expect(el.querySelector('[role="alert"]')?.textContent).toContain("couldn't be sent");
      expect(el.querySelector<HTMLTextAreaElement>('textarea')!.value).toContain('VMware role');
      expect(TestBed.inject(ToastService).toasts()).toEqual([]);
    });
  });
});
