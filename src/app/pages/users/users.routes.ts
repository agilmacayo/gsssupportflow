import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./user-list/user-list.component').then((m) => m.UserListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Users.View'] },
  },
  {
    path: 'new',
    loadComponent: () => import('./user-form/user-form.component').then((m) => m.UserFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Users.Create'] },
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./user-form/user-form.component').then((m) => m.UserFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Users.Edit'] },
  },
] satisfies Routes;
