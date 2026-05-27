import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./dashboard.component').then((m) => m.DashboardComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Dashboard.View'] },
  },
] satisfies Routes;
