import { NotificationChannel } from './enums';

export type TicketNotificationKind =
  | 'new'
  | 'created'
  | 'comment'
  | 'commentUpdated'
  | 'commentDeleted'
  | 'closed'
  | 'taken'
  | 'assigned'
  | 'status'
  | 'attachment'
  | 'commentAttachment';

export interface TicketEventNotificationDetails {
  kind: TicketNotificationKind;
  label: string;
  ticketNumber: number;
  title: string;
  actor?: string;
  requester?: string;
  excerpt?: string;
  description?: string;
  statusLabel?: string;
  fileName?: string;
  isReply?: boolean;
}

/** @deprecated Use TicketEventNotificationDetails */
export type NewTicketNotificationDetails = TicketEventNotificationDetails;

export interface Notification {
  id: number;
  title: string;
  message: string;
  channel: NotificationChannel;
  isRead: boolean;
  createdAt: string;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  ticketEvent?: TicketEventNotificationDetails | null;
  /** @deprecated Use ticketEvent */
  newTicketDetails?: TicketEventNotificationDetails | null;
}
