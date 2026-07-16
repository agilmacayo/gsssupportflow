import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { LucideBell } from '@lucide/angular';
import { SessionService } from '../../../core/auth/session.service';
import { Notification } from '../../../core/models/notification.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { formatDateTimeEs } from '../../utils/display-labels';
import { mapNotificationView, NotificationView } from '../../utils/notification-display.util';
import {
  extractProjectId,
  extractProjectIdFromNotificationFields,
} from '../../utils/notification-message.util';
import { NotificationRoute, resolveNotificationRoute } from '../../utils/notification-route.util';

const POLL_INTERVAL_MS = 60_000;

@Component({
  selector: 'app-notification-panel',
  standalone: true,
  imports: [LucideBell],
  template: `
    <div #panel class="notification-wrap">
      <button
        type="button"
        class="icon-btn"
        (click)="toggle($event)"
        [attr.aria-expanded]="open()"
        aria-haspopup="true"
        aria-label="Notificaciones"
      >
        <svg lucideBell [size]="20" />
        @if (unreadCount() > 0) {
          <span class="badge">{{ unreadCount() > 9 ? '9+' : unreadCount() }}</span>
        }
      </button>
      @if (open()) {
        <div class="dropdown" role="menu">
          <div class="dropdown-head">
            <span>Notificaciones</span>
            @if (unreadCount() > 0) {
              <button type="button" (click)="markAll($event)">Marcar todas</button>
            }
          </div>
          @if (loading()) {
            <p class="empty">Cargando...</p>
          } @else {
            @for (item of notificationViews(); track item.notification.id) {
              <button
                type="button"
                class="item"
                [class.unread]="!item.notification.isRead"
                (click)="openNotification(item, $event)"
              >
                <strong class="headline">{{ item.view.headline }}</strong>
                @if (item.view.actorName) {
                  <span class="actor">{{ item.view.actorName }}</span>
                }
                @if (item.view.entityTitle) {
                  <span class="entity-title">{{ item.view.entityTitle }}</span>
                }
                @if (item.view.entitySummary) {
                  <small class="summary">{{ item.view.entitySummary }}</small>
                }
                <time>{{ formatDate(item.view.createdAt) }}</time>
              </button>
            } @empty {
              <p class="empty">Sin notificaciones</p>
            }
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .notification-wrap {
        position: relative;
      }
      .icon-btn {
        position: relative;
        border: none;
        background: transparent;
        cursor: pointer;
        color: #64748b;
        padding: 0.5rem;
        border-radius: 8px;
        display: flex;
        transition: background-color 0.18s ease, color 0.18s ease;
      }
      .icon-btn:hover {
        background: #f1f5f9;
        color: #0f172a;
      }
      .badge {
        position: absolute;
        top: 2px;
        right: 2px;
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        border-radius: 999px;
        background: #ef4444;
        color: #fff;
        font-size: 0.625rem;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: gss-badge-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .dropdown {
        position: absolute;
        right: 0;
        top: calc(100% + 8px);
        width: 320px;
        max-height: 400px;
        overflow-y: auto;
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        box-shadow: 0 12px 40px rgba(15, 23, 42, 0.12);
        z-index: 300;
        transform-origin: top right;
        animation: gss-dropdown-in 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @keyframes gss-dropdown-in {
        from {
          opacity: 0;
          transform: translateY(-8px) scale(0.98);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }
      @keyframes gss-badge-in {
        from {
          opacity: 0;
          transform: scale(0.6);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }
      .dropdown-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.75rem 1rem;
        border-bottom: 1px solid #e2e8f0;
        font-weight: 600;
        font-size: 0.875rem;
      }
      .dropdown-head button {
        border: none;
        background: none;
        color: #0061d5;
        cursor: pointer;
        font-size: 0.75rem;
      }
      .item {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
        width: 100%;
        padding: 0.75rem 1rem;
        border: none;
        border-bottom: 1px solid #f1f5f9;
        background: #fff;
        cursor: pointer;
        text-align: left;
        transition: background-color 0.15s ease;
      }
      .item:hover {
        background: #f8fafc;
      }
      .item.unread {
        background: #eff6ff;
      }
      .item.unread:hover {
        background: #dbeafe;
      }
      .item strong.headline {
        font-size: 0.8125rem;
        color: #0f172a;
      }
      .item .actor {
        font-size: 0.8125rem;
        font-weight: 600;
        color: #1e293b;
      }
      .item .entity-title {
        font-size: 0.8125rem;
        font-weight: 500;
        color: #334155;
        line-height: 1.35;
      }
      .item .summary {
        font-size: 0.75rem;
        color: #64748b;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .item strong {
        font-size: 0.8125rem;
        color: #0f172a;
      }
      .item small {
        font-size: 0.75rem;
        color: #64748b;
        line-height: 1.4;
      }
      .item time {
        font-size: 0.6875rem;
        color: #94a3b8;
      }
      .empty {
        padding: 1rem;
        text-align: center;
        color: #94a3b8;
        font-size: 0.875rem;
        margin: 0;
      }
    `,
  ],
})
export class NotificationPanelComponent implements OnInit, OnDestroy {
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  readonly formatDate = formatDateTimeEs;
  notifications = signal<Notification[]>([]);
  notificationViews = signal<{ notification: Notification; view: NotificationView }[]>([]);
  unreadCount = signal(0);
  open = signal(false);
  loading = signal(false);

  ngOnInit(): void {
    this.load();
    this.pollTimer = setInterval(() => this.load(), POLL_INTERVAL_MS);
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) {
      return;
    }
    const panelEl = this.panelRef()?.nativeElement;
    if (panelEl?.contains(event.target as Node)) {
      return;
    }
    this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }

  toggle(event: Event): void {
    event.stopPropagation();
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.load();
    }
  }

  load(): void {
    this.loading.set(this.open());
    this.notificationService.getAll().subscribe({
      next: (items) => {
        this.notifications.set(items);
        this.notificationViews.set(
          items.map((notification) => ({
            notification,
            view: mapNotificationView(notification),
          })),
        );
        this.unreadCount.set(items.filter((n) => !n.isRead).length);
        this.loading.set(false);
      },
      error: () => {
        this.notifications.set([]);
        this.notificationViews.set([]);
        this.unreadCount.set(0);
        this.loading.set(false);
      },
    });
  }

  openNotification(
    item: { notification: Notification; view: NotificationView },
    event: Event,
  ): void {
    const n = item.notification;
    event.stopPropagation();
    if (!n.isRead) {
      this.notificationService.markRead(n.id).subscribe({
        next: () => this.load(),
        error: () => this.load(),
      });
    }

    const route = this.resolveRouteForNotification(n, item.view);

    this.open.set(false);
    this.navigateNotificationRoute(route, n.title);
  }

  private resolveRouteForNotification(
    notification: Notification,
    view: NotificationView,
  ): NotificationRoute {
    const route = resolveNotificationRoute(notification, {
      isEndUser: this.sessionService.isEndUser(),
    });
    if (route.type !== 'none') {
      return route;
    }

    if (!notification.title.toLowerCase().includes('tarea asignada')) {
      return route;
    }

    const projectId =
      extractProjectId(view.entitySummary) ||
      extractProjectId(view.entityTitle) ||
      extractProjectIdFromNotificationFields(
        notification.title,
        notification.message,
        notification.relatedEntityType,
        notification.relatedEntityId,
      );

    if (projectId > 0) {
      return { type: 'project-detail', projectId };
    }

    return route;
  }

  private navigateNotificationRoute(route: NotificationRoute, title: string): void {
    switch (route.type) {
      case 'deleted-info':
        void this.confirmDialog.warning('Este ticket ya no está disponible porque fue eliminado.', 'Ticket eliminado');
        return;
      case 'take-cases':
        void this.router.navigate(['/app/tickets/take-cases'], {
          queryParams: { highlight: route.highlight },
        });
        return;
      case 'ticket-detail':
        void this.router.navigate(['/app/tickets', route.ticketRef]);
        return;
      case 'project-detail':
        void this.router.navigate(['/app', 'projects', route.projectId]);
        return;
      case 'my-tickets':
        void this.router.navigate(['/app/tickets/my']);
        return;
      case 'my-history':
        void this.router.navigate(['/app/tickets/history']);
        return;
      case 'none':
        if (title.toLowerCase().includes('tarea asignada')) {
          void this.confirmDialog.warning(
            'No se pudo determinar el proyecto de esta notificación.',
            'Notificación',
          );
        }
        return;
    }
  }

  markAll(event: Event): void {
    event.stopPropagation();
    this.notificationService.markAllRead().subscribe({
      next: () => this.load(),
      error: () => this.load(),
    });
  }
}
