import { type Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./core/layout/tabs.page').then((m) => m.TabsPage),
    children: [
      { path: 'today', loadChildren: () => import('./features/today/today.routes') },
      { path: 'calories', loadChildren: () => import('./features/calories/calories.routes') },
      { path: 'log', loadChildren: () => import('./features/log/log.routes') },
      {
        path: 'goals',
        children: [
          { path: '', loadChildren: () => import('./features/goals/goals.routes') },
          { path: 'lifts', loadChildren: () => import('./features/lifts/lifts.routes') },
          { path: 'weight', loadChildren: () => import('./features/weight/weight.routes') },
        ],
      },
      { path: 'rewards', loadChildren: () => import('./features/rewards/rewards.routes') },
      { path: '', redirectTo: 'today', pathMatch: 'full' },
    ],
  },
  // Settings opens over the tabs (from the user icon on each tab), so Back returns to that tab.
  { path: 'settings', loadChildren: () => import('./features/settings/settings.routes') },
  { path: 'goals/settings', redirectTo: 'settings' },
  { path: '**', redirectTo: 'today' },
];
