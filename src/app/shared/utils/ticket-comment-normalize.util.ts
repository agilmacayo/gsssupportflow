import { TicketComment, TicketCommentAttachment } from '../../core/models/ticket.models';

export const TICKET_COMMENT_ATTACHMENTS_PLACEHOLDER = '(archivos adjuntos)';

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
