import { type Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./core/layout/tabs.page').then((m) => m.TabsPage),
    children: [
      { path: 'today', loadChildren: () => import('./features/today/today.routes') },
      { path: 'calories', loadChildren: () => import('./features/calories/calories.routes') },
      { path: '', redirectTo: 'today', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'today' },
];
