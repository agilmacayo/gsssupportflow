import { TicketComment, TicketHistory } from '../../core/models/ticket.models';
import { flattenTicketComments, htmlToPlainText } from './ticket-comment-tree.util';

export interface TicketHistoryView {
  entry: TicketHistory;
  actionLabel: string;
  meta: string;
  /** Texto del comentario o de la respuesta publicada. */
  excerpt: string;
  /** Comentario padre al que se respondió (solo CommentReply). */
  replyToExcerpt?: string;
  replyToAuthor?: string;
}

const ACTION_LABELS: Record<string, string> = {
  created: 'Ticket creado',
  create: 'Ticket creado',
  attachment: 'Adjunto agregado',
  statuschanged: 'Cambio de estado',
  assigned: 'Caso asignado',
  assign: 'Caso asignado',
  closed: 'Ticket cerrado',
  close: 'Ticket cerrado',
  comment: 'Comentario',
  commentreply: 'Respuesta a comentario',
  commentupdated: 'Comentario editado',
  commentdeleted: 'Comentario eliminado',
  takecase: 'Caso tomado',
  take: 'Caso tomado',
  updated: 'Ticket actualizado',
  update: 'Ticket actualizado',
};

const DESCRIPTION_REPLACEMENTS: [RegExp, string][] = [
  [/reply to comment #(\d+)/gi, 'Respuesta al comentario #$1'],
  [/response to comment #(\d+)/gi, 'Respuesta al comentario #$1'],
  [/respuesta al comentario #(\d+)/gi, 'Respuesta al comentario #$1'],
  [/comment #(\d+) edited/gi, 'Comentario #$1 editado'],
  [/comment #(\d+) deleted/gi, 'Comentario #$1 eliminado'],
  [/comentario #(\d+) editado/gi, 'Comentario #$1 editado'],
  [/comentario #(\d+) eliminado/gi, 'Comentario #$1 eliminado'],
  [/comment added/gi, 'Comentario agregado'],
  [/comment created/gi, 'Comentario publicado'],
  [/case taken/gi, 'El técnico tomó el caso'],
  [/take case/gi, 'El técnico tomó el caso'],
  [/ticket created/gi, 'Ticket registrado en el sistema'],
  [/status changed/gi, 'Se actualizó el estado del ticket'],
  [/assigned to/gi, 'Asignado a'],
  [/attachment added/gi, 'Se adjuntó un archivo'],
  [/attachment uploaded/gi, 'Se subió un archivo'],
];

function normalizeActionKey(action: string | null | undefined): string {
  return (action ?? '').replace(/[\s_-]/g, '').toLowerCase();
}

export function ticketHistoryActionLabel(action: string | null | undefined): string {
  if (!action?.trim()) {
    return 'Actividad';
  }
  const key = normalizeActionKey(action);
  if (ACTION_LABELS[key]) {
    return ACTION_LABELS[key];
  }
  return humanizeAction(action);
}

function humanizeAction(action: string): string {
  const spaced = action
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .trim();
  if (!spaced) {
    return action;
  }
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

export function translateTicketHistoryDescription(description: string | null | undefined): string {
  if (!description?.trim()) {
    return '';
  }
  let text = description.trim();
  for (const [pattern, replacement] of DESCRIPTION_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text;
}

export function isCommentRelatedHistoryAction(action: string | null | undefined): boolean {
  if (!action) {
    return false;
  }
  const key = normalizeActionKey(action);
  return (
    key === 'comment' ||
    key === 'commentreply' ||
    key === 'commentupdated' ||
    key === 'commentdeleted'
  );
}

export function extractCommentIdFromHistory(description: string | null | undefined): number | null {
  if (!description?.trim()) {
    return null;
  }
  const patterns = [
    /#(\d+)/,
    /comentario\s*#?\s*(\d+)/i,
    /comment\s*#?\s*(\d+)/i,
  ];
  for (const pattern of patterns) {
    const match = description.match(pattern);
    if (match?.[1]) {
      return Number(match[1]);
    }
  }
  return null;
}

function truncateExcerpt(text: string, maxLength = 280): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength - 1).trim()}…`;
}

function findCommentByTime(
  entry: TicketHistory,
  flat: TicketComment[],
  usedIds: Set<number>,
): TicketComment | undefined {
  const entryTime = new Date(entry.createdAt).getTime();
  let best: TicketComment | undefined;
  let bestDiff = Infinity;

  for (const comment of flat) {
    if (usedIds.has(comment.id)) {
      continue;
    }
    if (entry.userId != null && comment.userId !== entry.userId) {
      continue;
    }
    const diff = Math.abs(new Date(comment.createdAt).getTime() - entryTime);
    if (diff < bestDiff && diff <= 2 * 60 * 1000) {
      bestDiff = diff;
      best = comment;
    }
  }

  return best;
}

function findCommentById(flat: TicketComment[], id: number | null | undefined): TicketComment | undefined {
  if (id == null) {
    return undefined;
  }
  return flat.find((c) => c.id === id);
}

/** Comentario creado en el evento (no el padre en respuestas). */
function resolveCommentForEntry(
  entry: TicketHistory,
  flat: TicketComment[],
  usedIds: Set<number>,
): TicketComment | undefined {
  const key = normalizeActionKey(entry.action);

  if (key === 'commentreply') {
    return findCommentByTime(entry, flat, usedIds);
  }

  const parsedId = extractCommentIdFromHistory(entry.description ?? '');
  if (parsedId != null) {
    const byId = findCommentById(flat, parsedId);
    if (byId) {
      return byId;
    }
  }

  if (!isCommentRelatedHistoryAction(entry.action)) {
    return undefined;
  }

  return findCommentByTime(entry, flat, usedIds);
}

function resolveParentCommentForReply(
  entry: TicketHistory,
  flat: TicketComment[],
  reply: TicketComment | undefined,
): TicketComment | undefined {
  const parentId =
    extractCommentIdFromHistory(entry.description ?? '') ??
    reply?.parentCommentId ??
    null;
  return findCommentById(flat, parentId);
}

function shouldShowMeta(
  meta: string,
  excerpt: string,
  action: string,
  replyToExcerpt?: string,
): boolean {
  if (!meta.trim()) {
    return false;
  }
  const key = normalizeActionKey(action);
  if (key === 'commentreply' && replyToExcerpt) {
    return false;
  }
  if (!excerpt) {
    return true;
  }
  if (key === 'comment' || key === 'commentreply' || key === 'commentupdated') {
    return !/^(comentario agregado|comentario publicado|respuesta al comentario #\d+)$/i.test(meta.trim());
  }
  return true;
}

function commentPlainExcerpt(comment: TicketComment | undefined): string {
  if (!comment) {
    return '';
  }
  const text = htmlToPlainText(comment.content);
  if (!text || comment.isDeleted) {
    return 'Comentario eliminado';
  }
  return truncateExcerpt(text);
}

function buildExcerpt(comment: TicketComment | undefined, action: string | null | undefined): string {
  if (!comment) {
    return '';
  }
  const excerpt = commentPlainExcerpt(comment);
  const key = normalizeActionKey(action);
  if (key === 'commentupdated') {
    return `Texto actual: ${excerpt}`;
  }
  if (key === 'commentdeleted') {
    return '';
  }
  return excerpt;
}

function mapTicketHistoryEntry(raw: unknown): TicketHistory {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(record['id'] ?? record['Id'] ?? 0),
    ticketId: Number(record['ticketId'] ?? record['TicketId'] ?? 0),
    action: String(record['action'] ?? record['Action'] ?? ''),
    description: (record['description'] ?? record['Description'] ?? null) as string | null,
    userId: Number(record['userId'] ?? record['UserId'] ?? 0),
    userName: String(record['userName'] ?? record['UserName'] ?? ''),
    createdAt: String(record['createdAt'] ?? record['CreatedAt'] ?? ''),
  };
}

export function enrichTicketHistoryList(
  history: unknown,
  commentTree: TicketComment[] | null | undefined,
): TicketHistoryView[] {
  const list = normalizeTicketHistoryList(history);
  if (!list.length) {
    return [];
  }

  const flat = flattenTicketComments(commentTree ?? []);
  const usedIds = new Set<number>();

  return list.map((entry) => {
    try {
      const comment = resolveCommentForEntry(entry, flat, usedIds);
      if (comment) {
        usedIds.add(comment.id);
      }

      const meta = translateTicketHistoryDescription(entry.description ?? '');
      const excerpt = buildExcerpt(comment, entry.action);

      let replyToExcerpt: string | undefined;
      let replyToAuthor: string | undefined;
      if (normalizeActionKey(entry.action) === 'commentreply') {
        const parent = resolveParentCommentForReply(entry, flat, comment);
        const parentText = commentPlainExcerpt(parent);
        if (parentText) {
          replyToExcerpt = parentText;
          replyToAuthor = parent?.userName;
        }
      }

      return {
        entry,
        actionLabel: ticketHistoryActionLabel(entry.action),
        meta: shouldShowMeta(meta, excerpt, entry.action, replyToExcerpt) ? meta : '',
        excerpt,
        replyToExcerpt,
        replyToAuthor,
      };
    } catch {
      return fallbackHistoryView(entry);
    }
  });
}

function fallbackHistoryView(entry: TicketHistory): TicketHistoryView {
  return {
    entry,
    actionLabel: ticketHistoryActionLabel(entry.action),
    meta: translateTicketHistoryDescription(entry.description ?? ''),
    excerpt: '',
  };
}

/** Normaliza la respuesta de GET history (array directo u objeto envuelto). */
export function normalizeTicketHistoryList(data: unknown): TicketHistory[] {
  if (Array.isArray(data)) {
    return data.map((entry) => mapTicketHistoryEntry(entry));
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const nestedKeys = ['items', 'history', 'data', 'results', 'response'] as const;
    for (const key of nestedKeys) {
      const nested = record[key];
      if (Array.isArray(nested)) {
        return nested.map((entry) => mapTicketHistoryEntry(entry));
      }
    }
  }
  return [];
}
