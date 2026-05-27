import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./project-list/project-list.component').then((m) => m.ProjectListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.View'] },
  },
  {
    path: 'new',
    loadComponent: () => import('./project-form/project-form.component').then((m) => m.ProjectFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.Create'] },
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./project-form/project-form.component').then((m) => m.ProjectFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.Edit'] },
  },
  {
    path: ':id/board',
    loadComponent: () => import('./project-kanban/project-kanban.component').then((m) => m.ProjectKanbanComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.View'] },
  },
  {
    path: ':id',
    loadComponent: () => import('./project-detail/project-detail.component').then((m) => m.ProjectDetailComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Projects.View'] },
  },
] satisfies Routes;
