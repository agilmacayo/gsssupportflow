import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./role-list/role-list.component').then((m) => m.RoleListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Users.View'] },
  },
  {
    path: ':id/permissions',
    loadComponent: () =>
      import('./role-permissions/role-permissions.component').then((m) => m.RolePermissionsComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Users.Edit'] },
  },
] satisfies Routes;
