import { type Routes } from '@angular/router';

/** The welcome screen a new install opens on: today's weight and the goal weight. */
export default [
  { path: '', loadComponent: () => import('./welcome.page').then((m) => m.WelcomePage) },
] satisfies Routes;
