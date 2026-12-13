import { type Routes } from '@angular/router';

/** Settings, from the gear on Goals: units, appearance, links to goals, and backups. */
export default [
  { path: '', loadComponent: () => import('./settings.page').then((m) => m.SettingsPage) },
] satisfies Routes;
