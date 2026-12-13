import { type Routes } from '@angular/router';

/** Weight, under the Goals tab: the trend, the projection, weighing in, and week by week. */
export default [
  { path: '', loadComponent: () => import('./weight.page').then((m) => m.WeightPage) },
  {
    path: 'weeks',
    loadComponent: () => import('./weight-weeks.page').then((m) => m.WeightWeeksPage),
  },
] satisfies Routes;
