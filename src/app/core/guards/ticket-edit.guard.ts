import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../auth/session.service';
import { PermissionService } from '../services/permission.service';
import { TicketService } from '../services/ticket.service';
import { canEndUserEditTicket, toUserId } from '../../shared/utils/ticket-access';
import { isTicketRouteRef } from '../../shared/utils/ticket-route.util';

/** Tickets.Edit (admin) o solicitante dueño de ticket abierto sin tomar. */
export const ticketEditGuard: CanActivateFn = async (route) => {
  const session = inject(SessionService);
  const permissions = inject(PermissionService);
  const router = inject(Router);
  const ticketService = inject(TicketService);

  if (session.isMasterAdmin() || permissions.hasPermission('Tickets.Edit')) {
    return true;
  }

  const ref = route.paramMap.get('ticketRef')?.trim();
  if (!session.isEndUser() || !isTicketRouteRef(ref)) {
    return router.createUrlTree(['/app/tickets/my']);
  }

  const userId = toUserId(session.currentUser()?.id);
  if (!userId) {
    return router.createUrlTree(['/app/tickets/my']);
  }

  try {
    const ticket = await firstValueFrom(ticketService.getByRef(ref!));
    if (canEndUserEditTicket(ticket, userId)) {
      return true;
    }
  } catch {
    /* sin acceso */
  }

  return router.createUrlTree(['/app/tickets/my']);
};
