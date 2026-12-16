import { type Routes } from '@angular/router';
import { OnboardingStore } from './data/onboarding.store';

/**
 * Onboarding, which a new install opens on: a few short steps, each its own screen so Back goes
 * to the step before. The answers live in OnboardingStore until the last step saves them.
 */
export default [
  {
    path: '',
    providers: [OnboardingStore],
    children: [
      { path: '', loadComponent: () => import('./welcome.page').then((m) => m.WelcomePage) },
      { path: 'pace', loadComponent: () => import('./pace.page').then((m) => m.PacePage) },
      {
        path: 'calories',
        loadComponent: () => import('./calories-goal.page').then((m) => m.CaloriesGoalPage),
      },
      { path: 'plan', loadComponent: () => import('./plan.page').then((m) => m.PlanPage) },
      { path: 'enjoy', loadComponent: () => import('./enjoy.page').then((m) => m.EnjoyPage) },
      { path: 'lifts', loadComponent: () => import('./lifts.page').then((m) => m.LiftsPage) },
      { path: 'treats', loadComponent: () => import('./treats.page').then((m) => m.TreatsPage) },
      { path: 'extras', loadComponent: () => import('./extras.page').then((m) => m.ExtrasPage) },
      { path: 'ready', loadComponent: () => import('./ready.page').then((m) => m.ReadyPage) },
    ],
  },
] satisfies Routes;
