import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isTicketRouteRef } from '../../shared/utils/ticket-route.util';

/** Acepta PublicId (GUID) o id numérico legado en la URL. */
export const ticketRefGuard: CanActivateFn = (route) => {
  const ref = route.paramMap.get('ticketRef');
  if (!isTicketRouteRef(ref)) {
    return inject(Router).createUrlTree(['/app/tickets/my']);
  }
  return true;
};
