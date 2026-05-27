import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./settings-page/settings-page.component').then((m) => m.SettingsPageComponent),
  },
] satisfies Routes;
