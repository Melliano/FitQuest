import { type LoadChildren, type Route, type Routes } from '@angular/router';
import { notSetUpGuard, setUpGuard } from '@core/quest/setup.guard';

const today: LoadChildren = () => import('./features/today/today.routes');
const calories: LoadChildren = () => import('./features/calories/calories.routes');
const log: LoadChildren = () => import('./features/log/log.routes');
const goals: LoadChildren = () => import('./features/goals/goals.routes');
const weight: LoadChildren = () => import('./features/weight/weight.routes');
const lifts: LoadChildren = () => import('./features/lifts/lifts.routes');
const rewards: LoadChildren = () => import('./features/rewards/rewards.routes');
const points: LoadChildren = () => import('./features/points/points.routes');

/**
 * A screen pushed onto the current tab (or onto Settings), named after the screen that opens it so
 * its Back button says "‹ Today" and goes straight back there (core/layout/back-link.ts). Tapping
 * inside a screen never switches tabs: only the tab bar does.
 */
function pushed(path: string, backText: string, loadChildren: LoadChildren): Route {
  return { path, data: { backText }, loadChildren };
}

/** Goals and the screens it opens, at the top of the Goals tab or pushed from Today. */
function goalsTree(backText?: string): Routes {
  return [
    backText === undefined ? { path: '', loadChildren: goals } : pushed('', backText, goals),
    pushed('weight', 'Goals', weight),
    pushed('lifts', 'Goals', lifts),
  ];
}

export const routes: Routes = [
  // A new install asks for a weight first; every other screen waits until there is one.
  {
    path: 'welcome',
    canActivate: [notSetUpGuard],
    loadChildren: () => import('./features/welcome/welcome.routes'),
  },
  {
    path: '',
    canActivate: [setUpGuard],
    loadComponent: () => import('./core/layout/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'today',
        children: [
          { path: '', loadChildren: today },
          pushed('log', 'Today', log),
          pushed('calories', 'Today', calories),
          pushed('weight', 'Today', weight),
          pushed('rewards', 'Today', rewards),
          pushed('points', 'Today', points),
          // What's new "Show me" opens My lifts straight from Today.
          pushed('lifts', 'Today', lifts),
          { path: 'goals', children: goalsTree('Today') },
        ],
      },
      { path: 'calories', loadChildren: calories },
      { path: 'log', loadChildren: log },
      { path: 'goals', children: goalsTree() },
      { path: 'rewards', loadChildren: rewards },
      { path: '', redirectTo: 'today', pathMatch: 'full' },
    ],
  },
  // Settings opens over the tabs (from the user icon on each tab), so Back returns to that tab.
  {
    path: 'settings',
    canActivate: [setUpGuard],
    children: [
      { path: '', loadChildren: () => import('./features/settings/settings.routes') },
      {
        path: 'weight-goal',
        data: { backText: 'Settings' },
        loadComponent: () =>
          import('./features/weight/weight-goal.page').then((m) => m.WeightGoalPage),
      },
      pushed('lifts', 'Settings', lifts),
      pushed('rewards', 'Settings', rewards),
      {
        path: 'whats-new',
        data: { backText: 'Settings' },
        loadComponent: () =>
          import('./features/settings/whats-new.page').then((m) => m.WhatsNewPage),
      },
    ],
  },
  { path: 'goals/settings', redirectTo: 'settings' },
  { path: '**', redirectTo: 'today' },
];
