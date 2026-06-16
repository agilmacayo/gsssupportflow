import {
  TicketEventNotificationDetails,
  TicketNotificationKind,
} from '../../core/models/notification.models';

const KIND_LABELS: Record<TicketNotificationKind, string> = {
  new: 'Nuevo ticket',
  created: 'Ticket creado',
  comment: 'Nuevo comentario',
  commentUpdated: 'Comentario editado',
  commentDeleted: 'Comentario eliminado',
  closed: 'Ticket cerrado',
  taken: 'Caso tomado',
  assigned: 'Ticket asignado',
  status: 'Estado actualizado',
  attachment: 'Adjunto agregado',
  commentAttachment: 'Archivo en comentario',
};

const TITLE_TO_KIND: Record<string, TicketNotificationKind> = {
  'Nuevo ticket': 'new',
  'Ticket creado': 'created',
  'Nuevo comentario': 'comment',
  'Comentario editado': 'commentUpdated',
  'Comentario eliminado': 'commentDeleted',
  'Ticket cerrado': 'closed',
  'Caso tomado': 'taken',
  'Ticket asignado': 'assigned',
  'Estado actualizado': 'status',
  'Estado del ticket actualizado': 'status',
  'Adjunto agregado': 'attachment',
  'Archivo en comentario': 'commentAttachment',
};

function readString(raw: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = raw[key];
    if (value != null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return '';
}

function readNumber(raw: Record<string, unknown>, ...keys: string[]): number {
  for (const key of keys) {
    const value = Number(raw[key]);
    if (Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return 0;
}

function readBool(raw: Record<string, unknown>, ...keys: string[]): boolean {
  for (const key of keys) {
    const value = raw[key];
    if (typeof value === 'boolean') {
      return value;
    }
  }
  return false;
}

function resolveKind(raw: Record<string, unknown>, title: string): TicketNotificationKind | null {
  const fromPayload = readString(raw, 'kind', 'Kind') as TicketNotificationKind;
  if (fromPayload && KIND_LABELS[fromPayload]) {
    return fromPayload;
  }
  return TITLE_TO_KIND[title.trim()] ?? null;
}

function buildLabel(kind: TicketNotificationKind, isReply: boolean): string {
  if (kind === 'comment' && isReply) {
    return 'Nueva respuesta';
  }
  return KIND_LABELS[kind];
}

function parseJsonPayload(title: string, message: string): TicketEventNotificationDetails | null {
  if (!message.trim().startsWith('{')) {
    return null;
  }

  try {
    const raw = JSON.parse(message) as Record<string, unknown>;
    const kind = resolveKind(raw, title);
    const ticketNumber = readNumber(raw, 'ticketNumber', 'TicketNumber');
    const ticketTitle = readString(raw, 'title', 'Title');

    if (!kind || !ticketNumber) {
      return null;
    }

    const isReply = readBool(raw, 'isReply', 'IsReply');
    const requester = readString(raw, 'requester', 'Requester');
    const actor = readString(raw, 'actor', 'Actor');
    const excerpt = readString(raw, 'excerpt', 'Excerpt');
    const description = readString(raw, 'description', 'Description');
    const statusLabel = readString(raw, 'statusLabel', 'StatusLabel');
    const fileName = readString(raw, 'fileName', 'FileName');

    return {
      kind,
      label: buildLabel(kind, isReply),
      ticketNumber,
      title: ticketTitle || title.trim(),
      requester: requester || undefined,
      actor: actor || undefined,
      excerpt: excerpt || undefined,
      description: description || undefined,
      statusLabel: statusLabel || undefined,
      fileName: fileName || undefined,
      isReply: isReply || undefined,
    };
  } catch {
    return null;
  }
}

function parseLegacyNewTicket(
  title: string,
  message: string,
  relatedEntityType?: string | null,
): TicketEventNotificationDetails | null {
  const entityType = (relatedEntityType ?? '').trim().toLowerCase();
  const isTakeCase = entityType === 'tickettakecase';
  const isLegacyTicket = entityType === 'ticket' && title.trim() === 'Nuevo ticket';

  const registered = /^Se registró el ticket #(\d+):\s*(.+?)\.\s*Solicitado por:\s*(.+?)\.?\s*$/i.exec(
    message.trim(),
  );
  if (registered) {
    return {
      kind: 'new',
      label: 'Nuevo ticket',
      ticketNumber: Number(registered[1]),
      title: registered[2].trim(),
      requester: registered[3].trim(),
    };
  }

  const solicitud = /Solicitado por:\s*(.+?)(?:\s*(?:·|-)\s*Ticket\s*#(\d+)|$)/i.exec(message.trim());
  if (solicitud) {
    const requester = solicitud[1].trim().replace(/\s*(?:·|-)\s*Ticket\s*#\d+\s*$/i, '').trim();
    const ticketFromSolicitud = solicitud[2] ? Number(solicitud[2]) : 0;
    const ticketFromMessage = /Ticket\s*#(\d+)/i.exec(message);
    const ticketNumber = ticketFromSolicitud || (ticketFromMessage ? Number(ticketFromMessage[1]) : 0);
    if (!requester || !ticketNumber) {
      return null;
    }

    const notificationTitle = title.trim();
    const beforeSolicitud = message.split(/Solicitado por:/i)[0]?.trim() ?? '';
    const leadingParts = beforeSolicitud
      .split(/\s*(?:·|-)\s*/)
      .map((part) => part.trim())
      .filter(Boolean);

    let ticketTitle = notificationTitle !== 'Nuevo ticket' ? notificationTitle : '';
    let description = '';

    if (leadingParts.length === 1) {
      if (!ticketTitle) {
        ticketTitle = leadingParts[0];
      } else if (leadingParts[0].toLowerCase() !== ticketTitle.toLowerCase()) {
        description = leadingParts[0];
      }
    } else if (leadingParts.length > 1) {
      if (!ticketTitle) {
        ticketTitle = leadingParts[0];
        description = leadingParts.slice(1).join(' ');
      } else {
        description = leadingParts.join(' ');
      }
    }

    if (!ticketTitle) {
      return null;
    }

    return {
      kind: 'new',
      label: 'Nuevo ticket',
      ticketNumber,
      title: ticketTitle,
      requester,
      description: description || undefined,
    };
  }

  if (!isTakeCase && !isLegacyTicket && title.trim() !== 'Nuevo ticket') {
    return null;
  }

  return null;
}

function parseLegacyPlainEvent(
  title: string,
  message: string,
): TicketEventNotificationDetails | null {
  const kind = TITLE_TO_KIND[title.trim()];
  if (!kind || kind === 'new' || kind === 'created') {
    return null;
  }

  const ticketMatch = /ticket\s*#(\d+)/i.exec(message);
  if (!ticketMatch) {
    return null;
  }

  const ticketNumber = Number(ticketMatch[1]);
  const actorMatch = /por\s+(.+?)\.?$/i.exec(message);
  const actor = actorMatch?.[1]?.trim();

  return {
    kind,
    label: KIND_LABELS[kind],
    ticketNumber,
    title: '',
    actor: actor || undefined,
    excerpt: kind === 'comment' ? message : undefined,
  };
}

export function parseTicketNotification(
  title: string,
  message: string,
  relatedEntityType?: string | null,
): TicketEventNotificationDetails | null {
  const json = parseJsonPayload(title, message);
  if (json) {
    return json;
  }

  const legacyNew = parseLegacyNewTicket(title, message, relatedEntityType);
  if (legacyNew) {
    return legacyNew;
  }

  return parseLegacyPlainEvent(title, message);
}

export function isTakeCaseNotification(
  relatedEntityType?: string | null,
  ticketEvent?: TicketEventNotificationDetails | null,
): boolean {
  const entityType = (relatedEntityType ?? '').trim().toLowerCase();
  return entityType === 'tickettakecase' || ticketEvent?.kind === 'new';
}

/** @deprecated Use parseTicketNotification */
export function parseNewTicketNotification(
  title: string,
  message: string,
  relatedEntityType?: string | null,
): TicketEventNotificationDetails | null {
  const event = parseTicketNotification(title, message, relatedEntityType);
  return event?.kind === 'new' ? event : null;
}

/** @deprecated Use isTakeCaseNotification */
export function isNewTicketNotification(
  title: string,
  message: string,
  relatedEntityType?: string | null,
  newTicketDetails?: TicketEventNotificationDetails | null,
): boolean {
  if (newTicketDetails?.kind === 'new') {
    return true;
  }
  return isTakeCaseNotification(relatedEntityType, parseTicketNotification(title, message, relatedEntityType));
}
