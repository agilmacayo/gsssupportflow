import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./consumable-list/consumable-list.component').then((m) => m.ConsumableListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.View'] },
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./consumable-form/consumable-form.component').then((m) => m.ConsumableFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.Create'] },
  },
  {
    path: 'purchase-requests',
    loadComponent: () =>
      import('./purchase-request-list/purchase-request-list.component').then((m) => m.PurchaseRequestListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.View'] },
  },
  {
    path: 'printer-refills',
    loadComponent: () =>
      import('./printer-refill-list/printer-refill-list.component').then((m) => m.PrinterRefillListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.View'] },
  },
  {
    path: ':id/kardex',
    loadComponent: () => import('./kardex-view/kardex-view.component').then((m) => m.KardexViewComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.View'] },
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./consumable-form/consumable-form.component').then((m) => m.ConsumableFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.Edit'] },
  },
] satisfies Routes;
