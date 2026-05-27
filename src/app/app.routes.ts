import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { featureDisabledGuard } from './core/guards/feature-disabled.guard';
import authRoutes from './pages/auth/auth.routes';

export const routes: Routes = [
  ...authRoutes,
  {
    path: 'app',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadChildren: () => import('./pages/dashboard/dashboard.routes'),
      },
      {
        path: 'tickets',
        loadChildren: () => import('./pages/tickets/tickets.routes'),
      },
      {
        path: 'equipment',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/equipment/equipment.routes'),
      },
      {
        path: 'equipment-serialization',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/equipment-serialization/equipment-serialization.routes'),
      },
      {
        path: 'assignments',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/assignments/assignments.routes'),
      },
      {
        path: 'consumables',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/consumables/consumables.routes'),
      },
      {
        path: 'inventory',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/inventory/inventory.routes'),
      },
      {
        path: 'projects',
        loadChildren: () => import('./pages/projects/projects.routes'),
      },
      {
        path: 'reports',
        loadChildren: () => import('./pages/reports/reports.routes'),
      },
      {
        path: 'users',
        loadChildren: () => import('./pages/users/users.routes'),
      },
      {
        path: 'roles',
        loadChildren: () => import('./pages/roles/roles.routes'),
      },
      {
        path: 'organization',
        loadChildren: () => import('./pages/organization/organization.routes'),
      },
      {
        path: 'settings',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/settings/settings.routes'),
      },
    ],
  },
  { path: '', redirectTo: 'app/dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'app/dashboard' },
];
