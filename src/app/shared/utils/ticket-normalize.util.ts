import { Ticket } from '../../core/models/ticket.models';
import { ticketPublicIdFromApi } from './ticket-route.util';

export function mapTicket(raw: unknown): Ticket {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    publicId: ticketPublicIdFromApi(
      r['publicId'] ?? r['PublicId'] ?? r['publicID'] ?? r['public_id'],
    ),
    title: String(r['title'] ?? r['Title'] ?? ''),
    description: String(r['description'] ?? r['Description'] ?? ''),
    ticketTypeId: Number(r['ticketTypeId'] ?? r['TicketTypeId'] ?? 0),
    ticketTypeName: String(r['ticketTypeName'] ?? r['TicketTypeName'] ?? ''),
    ticketPriorityId: Number(r['ticketPriorityId'] ?? r['TicketPriorityId'] ?? 0),
    ticketPriorityName: String(r['ticketPriorityName'] ?? r['TicketPriorityName'] ?? ''),
    status: Number(r['status'] ?? r['Status'] ?? 0) as Ticket['status'],
    createdByUserId: Number(r['createdByUserId'] ?? r['CreatedByUserId'] ?? 0),
    createdByUserName: String(r['createdByUserName'] ?? r['CreatedByUserName'] ?? ''),
    assignedUserId: (r['assignedUserId'] ?? r['AssignedUserId'] ?? undefined) as number | undefined,
    assignedUserName: (r['assignedUserName'] ?? r['AssignedUserName'] ?? undefined) as string | undefined,
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    closedAt: (r['closedAt'] ?? r['ClosedAt'] ?? undefined) as string | undefined,
    canDelete: (r['canDelete'] ?? r['CanDelete'] ?? undefined) as boolean | undefined,
  };
}

export function mapTickets(list: unknown): Ticket[] {
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map(mapTicket);
}
