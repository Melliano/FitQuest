import { type Routes } from '@angular/router';

/** My lifts, under the Goals tab. */
export default [
  { path: '', loadComponent: () => import('./lifts.page').then((m) => m.LiftsPage) },
] satisfies Routes;
