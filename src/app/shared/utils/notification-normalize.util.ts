import { NotificationChannel } from '../../core/models/enums';
import { Notification } from '../../core/models/notification.models';

export function mapNotification(raw: unknown): Notification {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    title: String(r['title'] ?? r['Title'] ?? ''),
    message: String(r['message'] ?? r['Message'] ?? ''),
    channel: Number(r['channel'] ?? r['Channel'] ?? NotificationChannel.InApp) as NotificationChannel,
    isRead: Boolean(r['isRead'] ?? r['IsRead'] ?? false),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    relatedEntityType: (r['relatedEntityType'] ?? r['RelatedEntityType'] ?? undefined) as
      | string
      | undefined,
    relatedEntityId: (r['relatedEntityId'] ?? r['RelatedEntityId'] ?? undefined) as string | undefined,
  };
}

export function mapNotifications(list: unknown): Notification[] {
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map(mapNotification);
}
