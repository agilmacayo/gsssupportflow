import { TicketAttachment } from '../../core/models/ticket.models';

export function ticketAttachmentDownloadPath(ticketPublicId: string, attachmentId: number): string {
  return `/tickets/${ticketPublicId}/attachments/${attachmentId}/download`;
}

export function mapTicketAttachment(raw: unknown, ticketPublicId: string): TicketAttachment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const id = Number(r['id'] ?? r['Id'] ?? 0);
  return {
    id,
    ticketId: Number(r['ticketId'] ?? r['TicketId'] ?? 0),
    fileName: String(r['fileName'] ?? r['FileName'] ?? ''),
    contentType: String(r['contentType'] ?? r['ContentType'] ?? ''),
    fileSize: Number(r['fileSize'] ?? r['FileSize'] ?? 0),
    uploadedAt: String(
      r['uploadedAt'] ?? r['UploadedAt'] ?? r['createdAt'] ?? r['CreatedAt'] ?? '',
    ),
    downloadUrl: id > 0 ? ticketAttachmentDownloadPath(ticketPublicId, id) : undefined,
  };
}

export function normalizeTicketAttachments(raw: unknown, ticketPublicId: string): TicketAttachment[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((item) => mapTicketAttachment(item, ticketPublicId));
}
