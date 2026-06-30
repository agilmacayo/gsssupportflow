import { describe, expect, it } from 'vitest';
import { Notification } from '../../core/models/notification.models';
import { NotificationChannel } from '../../core/models/enums';
import { resolveNotificationRoute } from './notification-route.util';

const TICKET_PUBLIC_ID = '550e8400-e29b-41d4-a716-446655440000';

function notification(partial: Partial<Notification>): Notification {
  return {
    id: 1,
    title: '',
    message: '',
    channel: NotificationChannel.InApp,
    isRead: false,
    createdAt: '2026-06-17T10:00:00Z',
    ...partial,
  };
}

describe('resolveNotificationRoute', () => {
  it('returns deleted-info for DeletedTicket entity type', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Ticket eliminado #5',
        relatedEntityType: 'DeletedTicket',
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({ type: 'deleted-info' });
  });

  it('routes new ticket notifications to take-cases for technicians', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Nuevo ticket #12',
        relatedEntityType: 'Ticket',
        relatedEntityId: TICKET_PUBLIC_ID,
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({
      type: 'take-cases',
      highlight: TICKET_PUBLIC_ID,
    });
  });

  it('routes comment notifications to ticket detail', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Nuevo comentario en ticket #8',
        relatedEntityType: 'Ticket',
        relatedEntityId: TICKET_PUBLIC_ID,
      }),
      { isEndUser: true },
    );

    expect(route).toEqual({
      type: 'ticket-detail',
      ticketRef: TICKET_PUBLIC_ID,
    });
  });

  it('routes reply notifications to ticket detail', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Nueva respuesta en ticket #3',
        relatedEntityType: 'Ticket',
        relatedEntityId: '3',
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({ type: 'ticket-detail', ticketRef: '3' });
  });

  it('routes project task assignment to project detail', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Tarea asignada #12',
        message: JSON.stringify({
          actorName: 'Sistema',
          entityTitle: 'Mi tarea',
          entitySummary: 'Proyecto #5',
        }),
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({
      type: 'project-detail',
      projectId: 5,
    });
  });

  it('does not route project task assignment to ticket detail', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Tarea asignada #5',
        message: JSON.stringify({
          actorName: 'Sistema',
          entityTitle: 'NOTIFICACIÓN',
          entitySummary: 'Proyecto #5',
        }),
      }),
      { isEndUser: false },
    );

    expect(route.type).not.toBe('ticket-detail');
    expect(route).toEqual({
      type: 'project-detail',
      projectId: 5,
    });
  });

  it('routes project task assignment using related entity metadata', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Tarea asignada #12',
        relatedEntityType: 'ProjectTask',
        relatedEntityId: '5:12',
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({
      type: 'project-detail',
      projectId: 5,
    });
  });

  it('routes project task assignment using related entity id without entity type', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Tarea asignada #12',
        relatedEntityId: '5:12',
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({
      type: 'project-detail',
      projectId: 5,
    });
  });

  it('routes project task assignment when entity summary uses PascalCase keys', () => {
    const route = resolveNotificationRoute(
      notification({
        title: 'Tarea asignada #12',
        message: JSON.stringify({
          ActorName: 'Sistema',
          EntityTitle: 'Mi tarea',
          EntitySummary: 'Proyecto #7',
        }),
      }),
      { isEndUser: false },
    );

    expect(route).toEqual({
      type: 'project-detail',
      projectId: 7,
    });
  });
});
