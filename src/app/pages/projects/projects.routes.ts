import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./project-list/project-list.component').then((m) => m.ProjectListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.View', 'Projects.Edit'] },
  },
  {
    path: ':id/board',
    redirectTo: ':id',
    pathMatch: 'full',
  },
  {
    path: ':id',
    loadComponent: () => import('./project-detail/project-detail.component').then((m) => m.ProjectDetailComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.View', 'Projects.Edit'] },
  },
] satisfies Routes;
