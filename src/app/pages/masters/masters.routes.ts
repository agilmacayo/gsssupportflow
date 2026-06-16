import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

const catalogPage = () =>
  import('./catalog/catalog-master-page.component').then((m) => m.CatalogMasterPageComponent);

export default [
  {
    path: 'departments',
    loadComponent: () =>
      import('./departments/departments-page.component').then((m) => m.DepartmentsPageComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Users.View'] },
  },
  {
    path: 'brands',
    loadComponent: catalogPage,
    canActivate: [permissionGuard],
    data: {
      permissions: ['Equipment.View'],
      catalogConfig: {
        resource: 'brands',
        title: 'Marcas',
        subtitle: 'Mantenedor de marcas de equipos.',
        exportFileName: 'marcas',
        createLabel: 'Nueva marca',
      },
    },
  },
  {
    path: 'models',
    loadComponent: catalogPage,
    canActivate: [permissionGuard],
    data: {
      permissions: ['Equipment.View'],
      catalogConfig: {
        resource: 'models',
        title: 'Modelos',
        subtitle: 'Mantenedor de modelos de equipos.',
        exportFileName: 'modelos',
        createLabel: 'Nuevo modelo',
      },
    },
  },
  {
    path: 'colors',
    loadComponent: catalogPage,
    canActivate: [permissionGuard],
    data: {
      permissions: ['Equipment.View'],
      catalogConfig: {
        resource: 'colors',
        title: 'Colores',
        subtitle: 'Mantenedor de colores de equipos.',
        exportFileName: 'colores',
        createLabel: 'Nuevo color',
      },
    },
  },
  { path: '', pathMatch: 'full', redirectTo: 'departments' },
] satisfies Routes;
