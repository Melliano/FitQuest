import { type Routes } from '@angular/router';

/** Weight, pushed from Goals or Today (app.routes.ts): the trend, the projection, weighing in, history and the goal. */
export default [
  { path: '', loadComponent: () => import('./weight.page').then((m) => m.WeightPage) },
  {
    path: 'history',
    data: { backText: 'Weight' },
    loadComponent: () => import('./weight-history.page').then((m) => m.WeightHistoryPage),
  },
  // Week by week became History's Week view.
  { path: 'weeks', redirectTo: 'history' },
  {
    path: 'goal',
    data: { backText: 'Weight' },
    loadComponent: () => import('./weight-goal.page').then((m) => m.WeightGoalPage),
  },
] satisfies Routes;
