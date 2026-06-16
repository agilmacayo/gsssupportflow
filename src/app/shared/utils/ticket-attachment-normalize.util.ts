import { TicketAttachment } from '../../core/models/ticket.models';
import { ticketPublicIdFromApi } from './ticket-route.util';

export function buildTicketAttachmentUrls(
  publicId: string,
  attachmentId: number,
): { previewUrl: string; downloadUrl: string } {
  const normalized = ticketPublicIdFromApi(publicId);
  const downloadUrl = `/api/tickets/${normalized}/attachments/${attachmentId}/download`;
  return { previewUrl: downloadUrl, downloadUrl };
}

export function mapTicketAttachment(raw: unknown, publicId: string): TicketAttachment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const id = Number(r['id'] ?? r['Id'] ?? 0);
  const urls = id > 0 ? buildTicketAttachmentUrls(publicId, id) : { previewUrl: undefined, downloadUrl: undefined };
  return {
    id,
    ticketId: Number(r['ticketId'] ?? r['TicketId'] ?? 0),
    fileName: String(r['fileName'] ?? r['FileName'] ?? ''),
    contentType: String(r['contentType'] ?? r['ContentType'] ?? ''),
    fileSize: Number(r['fileSize'] ?? r['FileSize'] ?? 0),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? r['uploadedAt'] ?? r['UploadedAt'] ?? ''),
    previewUrl: urls.previewUrl,
    downloadUrl: urls.downloadUrl,
  };
}
