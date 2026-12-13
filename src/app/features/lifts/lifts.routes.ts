import { type Routes } from '@angular/router';

/** My lifts, under the Goals tab: the exercise list, and adding or changing an exercise. */
export default [
  { path: '', loadComponent: () => import('./lifts.page').then((m) => m.LiftsPage) },
  {
    path: 'new',
    loadComponent: () => import('./exercise-form.page').then((m) => m.ExerciseFormPage),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./exercise-form.page').then((m) => m.ExerciseFormPage),
  },
] satisfies Routes;
