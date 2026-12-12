import { type Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./rewards.page').then((m) => m.RewardsPage),
  },
] satisfies Routes;
