import { Routes } from '@angular/router';
import { adminOnlyGuard } from '../../core/guards/admin-only.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./reports-page/reports-page.component').then((m) => m.ReportsPageComponent),
    canActivate: [adminOnlyGuard],
  },
] satisfies Routes;
