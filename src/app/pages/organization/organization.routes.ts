import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./organization-page/organization-page.component').then((m) => m.OrganizationPageComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Organization.View'] },
  },
] satisfies Routes;
