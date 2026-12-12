import { type Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./goals.page').then((m) => m.GoalsPage),
  },
] satisfies Routes;
