import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./template-list/template-list.component').then((m) => m.TemplateListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.View'] },
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./template-form/template-form.component').then((m) => m.TemplateFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.Create'] },
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./template-form/template-form.component').then((m) => m.TemplateFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.Edit'] },
  },
  {
    path: 'serialize/new',
    loadComponent: () =>
      import('./serialize-form/serialize-form.component').then((m) => m.SerializeFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.Create'] },
  },
] satisfies Routes;
