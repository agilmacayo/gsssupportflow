import { TicketStatusCode } from '../../core/models/enums';
import { Ticket } from '../../core/models/ticket.models';
import { canEndUserDeleteTicket, ticketAssignedUserId } from './ticket-access';

/** Administrador: solo tickets abiertos que no fueron tomados ni cerrados. */
export function canAdminDeleteTicket(
  ticket: Pick<Ticket, 'status' | 'assignedUserId' | 'canDelete'>,
): boolean {
  if (ticket.canDelete === true) {
    return true;
  }
  const status = Number(ticket.status) as TicketStatusCode;
  if (status === TicketStatusCode.Closed) {
    return false;
  }
  if (status !== TicketStatusCode.Open) {
    return false;
  }
  return ticketAssignedUserId(ticket as Ticket) == null;
}

/** Admin con Tickets.Delete o solicitante dueño de ticket eliminable. */
export function canUserDeleteTicket(
  ticket: Pick<Ticket, 'status' | 'assignedUserId' | 'createdByUserId' | 'canDelete'>,
  currentUserId: number | null,
  hasAdminDeletePermission: boolean,
): boolean {
  if (hasAdminDeletePermission && canAdminDeleteTicket(ticket)) {
    return true;
  }
  return canEndUserDeleteTicket(ticket, currentUserId);
}
