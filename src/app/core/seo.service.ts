import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ContentService } from './content.service';

/** Title, description, Open Graph tags and Person structured data, written during prerender. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly content = inject(ContentService);

  /**
   * @param pageTitle shown before the name; omit on the home page
   * @param options.path page path relative to the site root, e.g. `projects/intranet`
   */
  apply(pageTitle?: string, options: { description?: string; path?: string } = {}): void {
    const { site } = this.content;
    const title = pageTitle ? `${pageTitle} | ${site.name}` : `${site.name} | Portfolio`;
    const description = options.description ?? site.seo.description;
    const url = new URL(options.path ?? '', site.siteUrl).href;
    const image = new URL(site.seo.image, site.siteUrl).href;

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.setCanonical(url);

    this.setStructuredData({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: site.name,
      url: site.siteUrl,
      image: site.photo ? new URL(site.photo.square, site.siteUrl).href : undefined,
      email: `mailto:${site.email}`,
      jobTitle: site.jobTitle,
      worksFor: this.content.currentJob?.company,
      address: site.location,
      sameAs: site.social.filter((s) => s.network !== 'email').map((s) => s.href),
    });
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private setStructuredData(data: object): void {
    const id = 'structured-data';
    let script = this.document.getElementById(id);
    if (!script) {
      script = this.document.createElement('script');
      script.id = id;
      script.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  }
}
