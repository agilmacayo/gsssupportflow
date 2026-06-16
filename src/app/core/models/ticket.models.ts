import { TicketStatusCode } from './enums';

export interface Ticket {
  id: number;
  /** Identificador opaco para URLs (no secuencial). */
  publicId: string;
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
  /** Solo tickets abiertos sin tomar (regla admin; requiere Tickets.Delete). */
  canDelete?: boolean;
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

export interface TicketCommentAttachment {
  id: number;
  ticketCommentId: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface TicketComment {
  id: number;
  ticketId: number;
  parentCommentId?: number | null;
  userId: number;
  userName: string;
  content: string;
  createdAt: string;
  updatedAt?: string | null;
  isDeleted?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  replyCount?: number;
  attachments?: TicketCommentAttachment[];
  replies?: TicketComment[];
}

export interface CreateTicketComment {
  content: string;
  parentCommentId?: number | null;
}

export interface UpdateTicketComment {
  content: string;
}

export interface TicketHistory {
  id: number;
  ticketId: number;
  action: string;
  description?: string | null;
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
  createdAt: string;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface TicketManagementReportFilters {
  assignedUserId?: number;
  departmentId?: number;
  status?: TicketStatusCode;
  from?: string;
  to?: string;
}

export interface TicketManagementReportRow {
  id: number;
  publicId: string;
  title: string;
  ticketTypeName: string;
  ticketPriorityName: string;
  status: TicketStatusCode;
  createdAt: string;
  closedAt?: string;
  assignedUserId?: number;
  assignedUserName: string;
  departmentId?: number;
  departmentName: string;
  resolutionHours?: number;
}

export interface TicketManagementReport {
  items: TicketManagementReportRow[];
  totalTickets: number;
  closedTickets: number;
  openTickets: number;
  inProgressTickets: number;
  pendingTickets: number;
  avgResolutionHours: number;
}
