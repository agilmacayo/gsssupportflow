import { Routes } from '@angular/router';
import { adminOnlyGuard } from './core/guards/admin-only.guard';
import { authGuard } from './core/guards/auth.guard';
import { endUserGuard } from './core/guards/end-user.guard';
import { featureDisabledGuard } from './core/guards/feature-disabled.guard';
import { technicianRouteGuard } from './core/guards/technician-route.guard';
import authRoutes from './pages/auth/auth.routes';

export const routes: Routes = [
  ...authRoutes,
  {
    path: 'app',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard, endUserGuard, technicianRouteGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./core/components/app-default-redirect.component').then(
            (m) => m.AppDefaultRedirectComponent,
          ),
      },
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
        loadChildren: () => import('./pages/equipment/equipment.routes'),
      },
      {
        path: 'equipment-serialization',
        loadChildren: () => import('./pages/equipment-serialization/equipment-serialization.routes'),
      },
      {
        path: 'assignments',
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
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/reports/reports.routes'),
      },
      {
        path: 'users',
        loadChildren: () => import('./pages/users/users.routes'),
      },
      {
        path: 'roles',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/roles/roles.routes'),
      },
      {
        path: 'organization',
        loadChildren: () => import('./pages/organization/organization.routes'),
      },
      {
        path: 'my-account',
        loadChildren: () => import('./pages/my-account/my-account.routes'),
      },
      {
        path: 'masters',
        canActivate: [adminOnlyGuard],
        loadChildren: () => import('./pages/masters/masters.routes'),
      },
      {
        path: 'settings',
        canActivate: [featureDisabledGuard],
        loadChildren: () => import('./pages/settings/settings.routes'),
      },
    ],
  },
  { path: '', redirectTo: 'app', pathMatch: 'full' },
  { path: '**', redirectTo: 'app' },
];
