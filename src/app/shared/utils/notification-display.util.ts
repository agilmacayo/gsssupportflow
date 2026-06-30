import { Notification } from '../../core/models/notification.models';
import {
  normalizeNotificationMessage,
  parseStructuredNotificationMessage,
} from './notification-message.util';

export interface NotificationView {
  headline: string;
  actorName: string;
  entityTitle: string;
  entitySummary: string;
  createdAt: string;
  isStructured: boolean;
}

interface StructuredPayload {
  actorName?: string;
  entityTitle?: string;
  entitySummary?: string;
}

export function mapNotificationView(notification: Notification): NotificationView {
  const structured = parseStructuredMessage(notification.message);
  if (structured) {
    return {
      headline: notification.title,
      actorName: structured.actorName ?? '',
      entityTitle: structured.entityTitle ?? '',
      entitySummary: structured.entitySummary ?? '',
      createdAt: notification.createdAt,
      isStructured: true,
    };
  }

  return mapLegacyNotificationView(notification);
}

function parseStructuredMessage(message: string): StructuredPayload | null {
  return parseStructuredNotificationMessage(message);
}

function mapLegacyNotificationView(notification: Notification): NotificationView {
  const message = normalizeNotificationMessage(notification.message);
  const headline = translateLegacyHeadline(notification.title, message);
  const registeredMatch = message.match(/^(.+?)\s+registró el ticket "(.+?)"\.?$/i);
  if (registeredMatch) {
    return {
      headline,
      actorName: registeredMatch[1].trim(),
      entityTitle: registeredMatch[2].trim(),
      entitySummary: '',
      createdAt: notification.createdAt,
      isStructured: false,
    };
  }

  const commentMatch = message.match(/^New comment on ticket #(\d+)\.?$/i);
  if (commentMatch) {
    return {
      headline: `Nuevo comentario en ticket #${commentMatch[1]}`,
      actorName: '',
      entityTitle: '',
      entitySummary: '',
      createdAt: notification.createdAt,
      isStructured: false,
    };
  }

  const closedMatch = message.match(/^Ticket #(\d+) was closed\.?$/i);
  if (closedMatch) {
    return {
      headline: `Ticket cerrado #${closedMatch[1]}`,
      actorName: '',
      entityTitle: '',
      entitySummary: '',
      createdAt: notification.createdAt,
      isStructured: false,
    };
  }

  return {
    headline,
    actorName: '',
    entityTitle: '',
    entitySummary: message,
    createdAt: notification.createdAt,
    isStructured: false,
  };
}

function translateLegacyHeadline(title: string, message: string): string {
  const normalized = title.trim().toLowerCase();
  const ticketMatch = message.match(/ticket #(\d+)/i) ?? title.match(/#(\d+)/);
  const ticketSuffix = ticketMatch ? ` #${ticketMatch[1]}` : '';

  switch (normalized) {
    case 'new comment':
      return `Nuevo comentario en ticket${ticketSuffix}`;
    case 'ticket closed':
      return `Ticket cerrado${ticketSuffix}`;
    case 'ticket assigned':
      return `Ticket asignado${ticketSuffix}`;
    case 'ticket status updated':
      return `Estado del ticket actualizado${ticketSuffix}`;
    case 'case taken':
      return `Caso tomado en ticket${ticketSuffix}`;
    case 'attachment added':
      return `Nuevo adjunto en ticket${ticketSuffix}`;
    case 'nuevo ticket registrado':
      return `Nuevo ticket${ticketSuffix}`;
    case 'nueva respuesta en ticket':
      return `Nueva respuesta en ticket${ticketSuffix}`;
    case 'ticket eliminado':
      return `Ticket eliminado${ticketSuffix}`;
    default:
      return title;
  }
}
