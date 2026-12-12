import { type Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./calories.page').then((m) => m.CaloriesPage),
  },
] satisfies Routes;
