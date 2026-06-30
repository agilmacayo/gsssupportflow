import { Notification } from '../../core/models/notification.models';
import { extractProjectIdFromNotificationFields } from './notification-message.util';
import { isTicketRouteRef, ticketPublicIdFromApi } from './ticket-route.util';

export type NotificationRoute =
  | { type: 'none' }
  | { type: 'deleted-info' }
  | { type: 'take-cases'; highlight: string }
  | { type: 'ticket-detail'; ticketRef: string }
  | { type: 'project-detail'; projectId: number }
  | { type: 'my-tickets' }
  | { type: 'my-history' };

export interface NotificationRouteContext {
  isEndUser: boolean;
}

export function resolveNotificationRoute(
  notification: Notification,
  context: NotificationRouteContext,
): NotificationRoute {
  const entityType = (notification.relatedEntityType ?? '').trim().toLowerCase();
  if (entityType === 'deletedticket') {
    return { type: 'deleted-info' };
  }

  const projectId = extractProjectIdFromNotificationFields(
    notification.title,
    notification.message,
    notification.relatedEntityType,
    notification.relatedEntityId,
  );
  if (projectId > 0) {
    return { type: 'project-detail', projectId };
  }

  const title = notification.title.trim().toLowerCase();
  const ticketRef = resolveTicketRef(notification);

  if (title.includes('nuevo ticket')) {
    if (!ticketRef) {
      return context.isEndUser ? { type: 'my-tickets' } : { type: 'none' };
    }
    return context.isEndUser
      ? { type: 'my-tickets' }
      : { type: 'take-cases', highlight: ticketRef };
  }

  if (title.includes('ticket eliminado')) {
    return { type: 'deleted-info' };
  }

  if (ticketRef) {
    if (title.includes('ticket cerrado') || title.includes('ticket closed')) {
      return { type: 'ticket-detail', ticketRef };
    }

    return { type: 'ticket-detail', ticketRef };
  }

  if (title.includes('ticket cerrado') || title.includes('ticket closed')) {
    return context.isEndUser ? { type: 'my-history' } : { type: 'my-tickets' };
  }

  return { type: 'none' };
}

export function resolveTicketRef(notification: Notification): string | null {
  const type = (notification.relatedEntityType ?? '').trim().toLowerCase();
  const relatedId = ticketPublicIdFromApi(notification.relatedEntityId);
  if (type === 'ticket' && isTicketRouteRef(relatedId)) {
    return relatedId;
  }

  const title = notification.title.trim().toLowerCase();
  if (title.includes('tarea asignada') || type === 'projecttask' || type === 'taskitem' || type === 'project') {
    return null;
  }

  const ticketTitleMatch = notification.title.match(
    /(?:ticket|comentario|respuesta|adjunto|caso).*#(\d+)/i,
  );
  if (ticketTitleMatch?.[1]) {
    return ticketTitleMatch[1];
  }

  const normalizedMessage = (notification.message ?? '').trim();
  const fromMessage = normalizedMessage.match(/ticket #(\d+)/i);
  if (fromMessage?.[1]) {
    return fromMessage[1];
  }

  return null;
}
