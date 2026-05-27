import { TicketStatusCode } from './enums';

export interface Ticket {
  id: number;
  title: string;
  description: string;
  ticketTypeId: number;
  ticketTypeName: string;
  ticketPriorityId: number;
  ticketPriorityName: string;
  status: TicketStatusCode;
  createdByUserId: number;
  createdByUserName: string;
  assignedUserId?: number;
  assignedUserName?: string;
  createdAt: string;
  closedAt?: string;
}

export interface CreateTicket {
  title: string;
  description: string;
  ticketTypeId: number;
  ticketPriorityId: number;
}

export interface UpdateTicket {
  title: string;
  description: string;
  ticketTypeId: number;
  ticketPriorityId: number;
}

export interface AssignTicket {
  assignedUserId: number;
}

export interface UpdateTicketStatus {
  status: TicketStatusCode;
}

export interface TicketComment {
  id: number;
  ticketId: number;
  userId: number;
  userName: string;
  content: string;
  createdAt: string;
}

export interface CreateTicketComment {
  content: string;
}

export interface TicketHistory {
  id: number;
  ticketId: number;
  action: string;
  description: string;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface TicketAttachment {
  id: number;
  ticketId: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  uploadedAt: string;
}
