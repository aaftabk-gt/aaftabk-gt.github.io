import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home.page') },
  { path: 'projects/:slug', loadComponent: () => import('./pages/project.page') },
  { path: 'resume', loadComponent: () => import('./pages/resume.page') },
  // Content editor: loaded only when visited, not linked from the site.
  { path: 'admin', loadComponent: () => import('./admin/admin.page') },
  { path: '**', loadComponent: () => import('./pages/not-found.page') },
];
