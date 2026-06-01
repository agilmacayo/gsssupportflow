import { TicketStatusCode } from '../../core/models/enums';
import { Ticket } from '../../core/models/ticket.models';

/** Convierte id de usuario (sesión, JWT o API) a número para comparaciones seguras. */
export function toUserId(value: unknown): number | null {
  if (value == null || value === '') {
    return null;
  }
  const id = Number(value);
  return Number.isFinite(id) ? id : null;
}

/** Lee assignedUserId aunque la API envíe camelCase o PascalCase. */
export function ticketAssignedUserId(ticket: Ticket): number | null {
  const raw =
    ticket.assignedUserId ??
    (ticket as Ticket & { AssignedUserId?: unknown }).AssignedUserId;
  return toUserId(raw);
}

/** Caso tomado o asignado (no está solo en bandeja abierta sin técnico). */
export function isTicketTaken(ticket: Pick<Ticket, 'status' | 'assignedUserId'>): boolean {
  if (ticketAssignedUserId(ticket as Ticket) != null) {
    return true;
  }
  const status = Number(ticket.status) as TicketStatusCode;
  return status !== TicketStatusCode.Open && status !== TicketStatusCode.Closed;
}

export function ticketIsClosed(status: Ticket['status'] | undefined): boolean {
  if (status == null) {
    return false;
  }
  if (typeof status === 'number') {
    return status === TicketStatusCode.Closed;
  }
  const key = String(status);
  if (key === 'Closed') {
    return true;
  }
  const n = Number(status);
  return Number.isFinite(n) && n === TicketStatusCode.Closed;
}

/** Solo tickets tomados/asignados y no cerrados pueden cerrarse. */
export function canCloseTicket(ticket: Pick<Ticket, 'status' | 'assignedUserId'>): boolean {
  if (ticketIsClosed(ticket.status)) {
    return false;
  }
  return isTicketTaken(ticket);
}

/** Solicitante: solo sus tickets abiertos y sin tomar/asignar. */
/** Mismas reglas que editar: propio, abierto y sin tomar/asignar. */
export function canEndUserDeleteTicket(
  ticket: Pick<Ticket, 'status' | 'assignedUserId' | 'createdByUserId'>,
  currentUserId: number | null,
): boolean {
  return canEndUserEditTicket(ticket, currentUserId);
}

export function canEndUserEditTicket(
  ticket: Pick<Ticket, 'status' | 'assignedUserId' | 'createdByUserId'>,
  currentUserId: number | null,
): boolean {
  if (!currentUserId || ticketCreatedByUserId(ticket as Ticket) !== currentUserId) {
    return false;
  }
  if (ticketIsClosed(ticket.status)) {
    return false;
  }
  return !isTicketTaken(ticket);
}

export function ticketCreatedByUserId(ticket: Ticket): number | null {
  const raw =
    ticket.createdByUserId ??
    (ticket as Ticket & { CreatedByUserId?: unknown }).CreatedByUserId;
  return toUserId(raw);
}
