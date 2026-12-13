import { type Routes } from '@angular/router';

/** Settings, from the user icon at the top right of every tab: units, appearance, links to goals, and backups. */
export default [
  { path: '', loadComponent: () => import('./settings.page').then((m) => m.SettingsPage) },
] satisfies Routes;
