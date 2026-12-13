import { type Routes } from '@angular/router';

/** Weight, under the Goals tab: the trend, the projection and weighing in. */
export default [
  { path: '', loadComponent: () => import('./weight.page').then((m) => m.WeightPage) },
] satisfies Routes;
