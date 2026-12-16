import { type Routes } from '@angular/router';

/** Your points, pushed from Today's points total (app.routes.ts), and one day's points from it. */
export default [
  { path: '', loadComponent: () => import('./points.page').then((m) => m.PointsPage) },
  {
    path: ':day',
    data: { backText: 'Your points' },
    loadComponent: () => import('./points-day.page').then((m) => m.PointsDayPage),
  },
] satisfies Routes;
