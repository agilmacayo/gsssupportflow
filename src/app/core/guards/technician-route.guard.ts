import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';

const TECHNICIAN_BLOCKED = [
  /^\/app\/assignments(\/|$)/,
  /^\/app\/equipment-serialization(\/|$)/,
  /^\/app\/consumables(\/|$)/,
  /^\/app\/inventory(\/|$)/,
];

/** Técnico: sin acceso a asignaciones ni inventario/serialización. */
export const technicianRouteGuard: CanActivateFn = (_route, state) => {
  const sessionService = inject(SessionService);
  if (!sessionService.hasTechnicianTicketWorkflow() || sessionService.isMasterAdmin()) {
    return true;
  }

  const path = state.url.split('?')[0].split('#')[0];
  if (TECHNICIAN_BLOCKED.some((pattern) => pattern.test(path))) {
    return inject(Router).createUrlTree(['/app/tickets/take-cases']);
  }

  return true;
};
