import { type Routes } from '@angular/router';

/** My lifts, under the Goals tab: the exercise list, each exercise's history, and adding or changing one. */
export default [
  { path: '', loadComponent: () => import('./lifts.page').then((m) => m.LiftsPage) },
  {
    path: 'new',
    loadComponent: () => import('./exercise-form.page').then((m) => m.ExerciseFormPage),
  },
  {
    path: ':id',
    loadComponent: () => import('./exercise-history.page').then((m) => m.ExerciseHistoryPage),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./exercise-form.page').then((m) => m.ExerciseFormPage),
  },
] satisfies Routes;
