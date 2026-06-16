import { NotificationChannel } from '../../core/models/enums';
import { Notification } from '../../core/models/notification.models';
import { parseTicketNotification } from './notification-ticket-parse.util';

const TITLE_TRANSLATIONS: Record<string, string> = {
  'Ticket created': 'Ticket creado',
  'New comment': 'Nuevo comentario',
  'Case taken': 'Caso tomado',
  'Ticket closed': 'Ticket cerrado',
  'Attachment added': 'Adjunto agregado',
  'Ticket assigned': 'Ticket asignado',
  'Ticket status updated': 'Estado del ticket actualizado',
  'Task assigned': 'Tarea asignada',
  'Purchase request updated': 'Solicitud de compra actualizada',
};

const MESSAGE_TRANSLATIONS: Array<{ pattern: RegExp; replace: string | ((...args: string[]) => string) }> = [
  { pattern: /^Ticket #(\d+) created\.$/, replace: 'Se registró el ticket #$1.' },
  { pattern: /^Ticket #(\d+): (.+)$/, replace: 'El ticket #$1: $2' },
  { pattern: /^New comment on ticket #(\d+)\.$/, replace: 'Nuevo comentario en el ticket #$1.' },
  { pattern: /^Ticket #(\d+) was taken\.$/, replace: 'El ticket #$1 fue tomado.' },
  { pattern: /^Ticket #(\d+) was closed\.$/, replace: 'El ticket #$1 fue cerrado.' },
  { pattern: /^Ticket #(\d+) assigned\.$/, replace: 'Se le asignó el ticket #$1.' },
  { pattern: /^Ticket #(\d+) assigned to you\.$/, replace: 'Se le asignó el ticket #$1.' },
  {
    pattern: /^Ticket #(\d+) is now (\w+)\.$/,
    replace: (_id, status) => `El ticket #${_id} cambió a estado: ${translateStatus(status)}.`,
  },
  {
    pattern: /^File '(.+)' was added to ticket #(\d+)\.$/,
    replace: (fileName, ticketId) => `Se agregó el archivo '${fileName}' al ticket #${ticketId}.`,
  },
  {
    pattern: /^You were assigned to task '(.+)' in project #(\d+)\.$/,
    replace: (title, projectId) => `Se le asignó la tarea '${title}' en el proyecto #${projectId}.`,
  },
  {
    pattern: /^You were assigned to task '(.+)'\.$/,
    replace: (title) => `Se le asignó la tarea '${title}'.`,
  },
  {
    pattern: /^Purchase request #(\d+) status changed to (\w+)\.$/,
    replace: (id, status) => `La solicitud de compra #${id} cambió a estado: ${status}.`,
  },
];

function translateStatus(status: string): string {
  const map: Record<string, string> = {
    Open: 'Abierto',
    Taken: 'Tomado',
    InProgress: 'En progreso',
    Pending: 'Pendiente',
    Resolved: 'Resuelto',
    Closed: 'Cerrado',
  };
  return map[status] ?? status;
}

function translateNotificationTitle(title: string): string {
  const trimmed = title.trim();
  return TITLE_TRANSLATIONS[trimmed] ?? trimmed;
}

function translateNotificationMessage(message: string): string {
  const trimmed = message.trim();
  if (trimmed.startsWith('{')) {
    return trimmed;
  }

  for (const { pattern, replace } of MESSAGE_TRANSLATIONS) {
    const match = trimmed.match(pattern);
    if (!match) {
      continue;
    }
    if (typeof replace === 'string') {
      return trimmed.replace(pattern, replace);
    }
    return replace(...match.slice(1));
  }
  return trimmed;
}

export function mapNotification(raw: unknown): Notification {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const title = translateNotificationTitle(String(r['title'] ?? r['Title'] ?? ''));
  const message = translateNotificationMessage(String(r['message'] ?? r['Message'] ?? ''));
  const relatedEntityType = (r['relatedEntityType'] ?? r['RelatedEntityType'] ?? null) as string | null;
  const ticketEvent = parseTicketNotification(title, message, relatedEntityType);

  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    title,
    message,
    channel: Number(r['channel'] ?? r['Channel'] ?? NotificationChannel.System) as NotificationChannel,
    isRead: Boolean(r['isRead'] ?? r['IsRead'] ?? false),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    relatedEntityType,
    relatedEntityId: (r['relatedEntityId'] ?? r['RelatedEntityId'] ?? null) as string | null,
    ticketEvent,
    newTicketDetails: ticketEvent?.kind === 'new' ? ticketEvent : null,
  };
}
