import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { ticketEditGuard } from '../../core/guards/ticket-edit.guard';
import { ticketRefGuard } from '../../core/guards/ticket-ref.guard';

export default [
  {
    path: '',
    loadComponent: () => import('./ticket-list/ticket-list.component').then((m) => m.TicketListComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.ViewAll'] },
  },
  {
    path: 'my',
    loadComponent: () => import('./ticket-my/ticket-my.component').then((m) => m.TicketMyComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.View'], listMode: 'active' },
  },
  {
    path: 'history',
    loadComponent: () => import('./ticket-my/ticket-my.component').then((m) => m.TicketMyComponent),
    canActivate: [permissionGuard],
    data: { permissions: ['Tickets.View'], listMode: 'history' },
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
    path: ':ticketRef/edit',
    loadComponent: () =>
      import('./ticket-edit-launcher/ticket-edit-launcher.component').then(
        (m) => m.TicketEditLauncherComponent,
      ),
    canActivate: [ticketRefGuard, ticketEditGuard],
  },
  {
    path: ':ticketRef',
    loadComponent: () => import('./ticket-detail/ticket-detail.component').then((m) => m.TicketDetailComponent),
    canActivate: [ticketRefGuard, permissionGuard],
    data: { permissions: ['Tickets.View', 'Tickets.Comment'] },
  },
] satisfies Routes;
