import { type Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./log.page').then((m) => m.LogPage),
  },
] satisfies Routes;
