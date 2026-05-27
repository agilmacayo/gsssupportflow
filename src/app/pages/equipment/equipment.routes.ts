import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./equipment-list/equipment-list.component').then((m) => m.EquipmentListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.View'] },
  },
  {
    path: 'new',
    loadComponent: () => import('./equipment-form/equipment-form.component').then((m) => m.EquipmentFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.Create'] },
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./equipment-form/equipment-form.component').then((m) => m.EquipmentFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.Edit'] },
  },
  {
    path: ':id',
    loadComponent: () => import('./equipment-detail/equipment-detail.component').then((m) => m.EquipmentDetailComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Equipment.View'] },
  },
] satisfies Routes;
