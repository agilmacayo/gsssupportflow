import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./reports-page/reports-page.component').then((m) => m.ReportsPageComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Reports.Export'] },
  },
] satisfies Routes;
