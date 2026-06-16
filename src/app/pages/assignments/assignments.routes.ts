import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./assignment-list/assignment-list.component').then((m) => m.AssignmentListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.View'] },
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./assignment-form/assignment-form.component').then((m) => m.AssignmentFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.Assign'] },
  },
] satisfies Routes;
