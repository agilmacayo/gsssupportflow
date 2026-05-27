import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./ticket-list/ticket-list.component').then((m) => m.TicketListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.View'] },
  },
  {
    path: 'my',
    loadComponent: () => import('./ticket-my/ticket-my.component').then((m) => m.TicketMyComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.View'] },
  },
  {
    path: 'take-cases',
    loadComponent: () =>
      import('./ticket-take-cases/ticket-take-cases.component').then((m) => m.TicketTakeCasesComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.TakeCase'] },
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./ticket-new-entry/ticket-new-entry.component').then((m) => m.TicketNewEntryComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.Create'] },
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./ticket-form/ticket-form.component').then((m) => m.TicketFormComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.Edit'] },
  },
  {
    path: ':id',
    loadComponent: () => import('./ticket-detail/ticket-detail.component').then((m) => m.TicketDetailComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.View'] },
  },
] satisfies Routes;
