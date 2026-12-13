import { type Routes } from '@angular/router';

/** Weight, under the Goals tab: the trend, the projection, weighing in, week by week and the goal. */
export default [
  { path: '', loadComponent: () => import('./weight.page').then((m) => m.WeightPage) },
  {
    path: 'weeks',
    loadComponent: () => import('./weight-weeks.page').then((m) => m.WeightWeeksPage),
  },
  {
    path: 'goal',
    loadComponent: () => import('./weight-goal.page').then((m) => m.WeightGoalPage),
  },
] satisfies Routes;
