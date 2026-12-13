import { type Routes } from '@angular/router';

/** Weight, pushed from Goals or Today (app.routes.ts): the trend, the projection, weighing in, week by week and the goal. */
export default [
  { path: '', loadComponent: () => import('./weight.page').then((m) => m.WeightPage) },
  {
    path: 'weeks',
    data: { backText: 'Weight' },
    loadComponent: () => import('./weight-weeks.page').then((m) => m.WeightWeeksPage),
  },
  {
    path: 'goal',
    data: { backText: 'Weight' },
    loadComponent: () => import('./weight-goal.page').then((m) => m.WeightGoalPage),
  },
] satisfies Routes;
