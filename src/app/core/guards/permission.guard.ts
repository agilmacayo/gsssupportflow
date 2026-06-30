import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { PermissionService } from '../services/permission.service';

const END_USER_BLOCKED_PERMISSIONS = new Set([
  'Tickets.TakeCase',
  'Tickets.ViewAll',
  'Tickets.Edit',
  'Tickets.Assign',
]);

const TECHNICIAN_BLOCKED_PERMISSIONS = new Set([
  'Equipment.View',
  'Equipment.Create',
  'Equipment.Edit',
  'Equipment.Assign',
  'Equipment.Delete',
  'Inventory.View',
]);

export const permissionGuard: CanActivateFn = (route) => {
  const permissionService = inject(PermissionService);
  const sessionService = inject(SessionService);
  const router = inject(Router);
  const required = route.data['permissions'] as string[] | undefined;

  if (!required?.length) {
    return true;
  }

  if (sessionService.isMasterAdmin()) {
    return true;
  }

  if (
    sessionService.hasTechnicianTicketWorkflow() &&
    required.some((p) => TECHNICIAN_BLOCKED_PERMISSIONS.has(p))
  ) {
    return router.createUrlTree(['/app/tickets/take-cases']);
  }

  if (
    sessionService.isEndUser() &&
    required.some((p) => END_USER_BLOCKED_PERMISSIONS.has(p))
  ) {
    return router.createUrlTree(['/app/tickets/my']);
  }

  const allowed = required.some((p) => permissionService.hasPermission(p));
  if (allowed) {
    return true;
  }

  // Evita bucles cuando la ruta destino requiere un permiso que el usuario no posee.
  if (
    required.includes('Tickets.ViewAll') &&
    !permissionService.hasPermission('Tickets.ViewAll') &&
    permissionService.hasPermission('Tickets.View')
  ) {
    return router.createUrlTree(['/app/tickets/my']);
  }

  const fallbackRoute =
    (permissionService.hasPermission('Dashboard.View') && '/app/dashboard') ||
    (permissionService.hasPermission('Tickets.View') && '/app/tickets/my') ||
    (permissionService.hasPermission('Projects.View') && '/app/projects') ||
    (permissionService.hasPermission('Users.View') && '/app/users') ||
    (permissionService.hasPermission('Organization.View') && '/app/organization') ||
    '/login';

  return router.createUrlTree([fallbackRoute]);
};
