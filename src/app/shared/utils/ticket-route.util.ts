import { Ticket } from '../../core/models/ticket.models';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const UUID_32_RE = /^[0-9a-f]{32}$/i;

export function isTicketPublicId(value: string | null | undefined): boolean {
  return !!value && UUID_RE.test(value.trim());
}

export function isTicketInternalId(value: string | null | undefined): boolean {
  if (!value || !/^\d+$/.test(value.trim())) {
    return false;
  }
  const id = Number(value);
  return Number.isInteger(id) && id > 0;
}

/** Referencia válida en la ruta: GUID opaco o id numérico (compatibilidad). */
export function isTicketRouteRef(value: string | null | undefined): boolean {
  return isTicketPublicId(value) || isTicketInternalId(value);
}

export function ticketPublicIdFromApi(value: unknown): string {
  if (value == null) {
    return '';
  }
  let s = typeof value === 'string' ? value.trim() : String(value).trim();
  if (UUID_32_RE.test(s)) {
    s = `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
  }
  return s.toLowerCase();
}

export function ticketDetailPath(ticket: Pick<Ticket, 'publicId' | 'id'>): string[] {
  const publicId = ticketPublicIdFromApi(ticket.publicId);
  if (isTicketPublicId(publicId)) {
    return ['/app/tickets', publicId];
  }
  if (ticket.id > 0) {
    return ['/app/tickets', String(ticket.id)];
  }
  return ['/app/tickets/my'];
}

export function ticketEditPath(ticket: Pick<Ticket, 'publicId' | 'id'>): string[] {
  return [...ticketDetailPath(ticket), 'edit'];
}

/** Id opaco para llamadas API (publicId o resolución pendiente). */
export function ticketApiRef(ticket: Pick<Ticket, 'publicId' | 'id'>): string {
  const publicId = ticketPublicIdFromApi(ticket.publicId);
  if (isTicketPublicId(publicId)) {
    return publicId;
  }
  return String(ticket.id);
}

/** Compara un ticket con una referencia de ruta o notificación (publicId o id numérico). */
export function ticketMatchesRef(
  ticket: Pick<Ticket, 'publicId' | 'id'>,
  ref: string | null | undefined,
): boolean {
  const normalizedRef = (ref ?? '').trim();
  if (!normalizedRef) {
    return false;
  }

  const publicId = ticketPublicIdFromApi(normalizedRef);
  if (isTicketPublicId(publicId)) {
    return ticketPublicIdFromApi(ticket.publicId) === publicId;
  }

  if (isTicketInternalId(normalizedRef)) {
    return ticket.id === Number(normalizedRef);
  }

  return false;
}
