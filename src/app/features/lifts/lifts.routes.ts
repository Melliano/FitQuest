import { type Routes } from '@angular/router';

/** My lifts, pushed from Goals or Settings (app.routes.ts): the exercise list, each exercise's history, and adding or changing one. */
export default [
  { path: '', loadComponent: () => import('./lifts.page').then((m) => m.LiftsPage) },
  {
    path: 'new',
    data: { backText: 'My lifts' },
    loadComponent: () => import('./exercise-form.page').then((m) => m.ExerciseFormPage),
  },
  {
    path: ':id',
    data: { backText: 'My lifts' },
    loadComponent: () => import('./exercise-history.page').then((m) => m.ExerciseHistoryPage),
  },
  {
    path: ':id/edit',
    // The form says the exercise's name once it has it.
    data: { backText: 'Exercise' },
    loadComponent: () => import('./exercise-form.page').then((m) => m.ExerciseFormPage),
  },
] satisfies Routes;
