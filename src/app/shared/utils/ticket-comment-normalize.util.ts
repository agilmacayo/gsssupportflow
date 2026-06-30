import { TicketComment, TicketCommentAttachment } from '../../core/models/ticket.models';
import { plainTextFromHtml } from '../../pages/tickets/ticket-form/ticket-form.validators';
import { contentToCommentHtml } from './ticket-comment-tree.util';

export const TICKET_COMMENT_ATTACHMENTS_PLACEHOLDER = '(archivos adjuntos)';
export const TICKET_COMMENT_DELETED_PLACEHOLDER = '<p><em>Comentario eliminado</em></p>';

export function mapTicketCommentAttachment(raw: unknown): TicketCommentAttachment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    ticketCommentId: Number(r['ticketCommentId'] ?? r['TicketCommentId'] ?? 0),
    fileName: String(r['fileName'] ?? r['FileName'] ?? ''),
    contentType: String(r['contentType'] ?? r['ContentType'] ?? ''),
    fileSize: Number(r['fileSize'] ?? r['FileSize'] ?? 0),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    previewUrl: (r['previewUrl'] ?? r['PreviewUrl'] ?? undefined) as string | undefined,
    downloadUrl: (r['downloadUrl'] ?? r['DownloadUrl'] ?? undefined) as string | undefined,
  };
}

export function mapTicketComment(raw: unknown): TicketComment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const replies = r['replies'] ?? r['Replies'];
  const attachments = r['attachments'] ?? r['Attachments'];
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    ticketId: Number(r['ticketId'] ?? r['TicketId'] ?? 0),
    parentCommentId: (r['parentCommentId'] ?? r['ParentCommentId'] ?? null) as number | null,
    userId: Number(r['userId'] ?? r['UserId'] ?? 0),
    userName: String(r['userName'] ?? r['UserName'] ?? ''),
    content: String(r['content'] ?? r['Content'] ?? ''),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    updatedAt: (r['updatedAt'] ?? r['UpdatedAt'] ?? null) as string | null,
    isDeleted: Boolean(r['isDeleted'] ?? r['IsDeleted'] ?? false),
    canEdit: (r['canEdit'] ?? r['CanEdit']) as boolean | undefined,
    canDelete: (r['canDelete'] ?? r['CanDelete']) as boolean | undefined,
    replyCount: Number(r['replyCount'] ?? r['ReplyCount'] ?? 0) || undefined,
    attachments: Array.isArray(attachments) ? attachments.map(mapTicketCommentAttachment) : [],
    replies: Array.isArray(replies) ? replies.map(mapTicketComment) : [],
  };
}

export function isTicketCommentPlaceholderContent(content: string | null | undefined): boolean {
  const text = (content ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim()
    .toLowerCase();
  return text === TICKET_COMMENT_ATTACHMENTS_PLACEHOLDER || text === 'archivos adjuntos';
}

export function isTicketCommentDeletedContent(content: string | null | undefined): boolean {
  const text = plainTextFromHtml(content).trim().toLowerCase();
  return text === 'comentario eliminado';
}

/** HTML seguro para mostrar en el hilo (texto plano, eliminado o placeholder de adjuntos). */
export function resolveTicketCommentDisplayHtml(
  content: string | null | undefined,
  isDeleted?: boolean,
): string {
  if (isDeleted) {
    const raw = (content ?? '').trim();
    if (raw && isTicketCommentDeletedContent(raw)) {
      return raw;
    }
    if (raw && plainTextFromHtml(raw)) {
      return raw;
    }
    return TICKET_COMMENT_DELETED_PLACEHOLDER;
  }

  const raw = (content ?? '').trim();
  if (!raw) {
    return '';
  }
  if (isTicketCommentPlaceholderContent(raw)) {
    return '';
  }
  if (!/<[a-z][\s\S]*>/i.test(raw)) {
    return contentToCommentHtml(raw);
  }
  return raw;
}

export function shouldShowTicketCommentBody(
  content: string | null | undefined,
  isDeleted?: boolean,
): boolean {
  if (isDeleted) {
    return true;
  }
  return !!resolveTicketCommentDisplayHtml(content, false);
}
