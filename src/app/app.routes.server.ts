import { inject } from '@angular/core';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { ContentService } from './core/content.service';

export const serverRoutes: ServerRoute[] = [
  // Every real page is prerendered to static HTML at build time.
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'resume', renderMode: RenderMode.Prerender },
  {
    path: 'projects/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => inject(ContentService).projects.map((p) => ({ slug: p.slug })),
  },
  // The content editor runs in the browser only (it needs the visitor's GitHub token).
  { path: 'admin', renderMode: RenderMode.Client },
  // Any other URL is served by GitHub Pages' 404.html (a copy of the client shell),
  // which then shows the Angular not-found page.
  { path: '**', renderMode: RenderMode.Client },
];
