import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./inventory-list/inventory-list.component').then((m) => m.InventoryListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Inventory.View'] },
  },
] satisfies Routes;
