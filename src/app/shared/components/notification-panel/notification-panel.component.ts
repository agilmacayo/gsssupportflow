import { Component, inject, signal } from '@angular/core';
import { LucideBell } from '@lucide/angular';
import { Notification } from '../../../core/models/notification.models';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-notification-panel',
  standalone: true,
  imports: [LucideBell],
  template: `
    <div class="notification-wrap">
      <button type="button" class="icon-btn" (click)="toggle()" aria-label="Notificaciones">
        <svg lucideBell [size]="20" />
        @if (unreadCount() > 0) {
          <span class="badge">{{ unreadCount() > 9 ? '9+' : unreadCount() }}</span>
        }
      </button>
      @if (open()) {
        <div class="dropdown">
          <div class="dropdown-head">
            <span>Notificaciones</span>
            <button type="button" (click)="markAll($event)">Marcar todas</button>
          </div>
          @for (n of notifications(); track n.id) {
            <button type="button" class="item" [class.unread]="!n.isRead" (click)="markRead(n, $event)">
              <strong>{{ n.title }}</strong>
              <small>{{ n.message }}</small>
            </button>
          } @empty {
            <p class="empty">Sin notificaciones</p>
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
      }
      .item.unread {
        background: #eff6ff;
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
export class NotificationPanelComponent {
  private readonly notificationService = inject(NotificationService);

  notifications = signal<Notification[]>([]);
  unreadCount = signal(0);
  open = signal(false);

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.load();
    }
  }

  load(): void {
    this.notificationService.getAll().subscribe((items) => {
      this.notifications.set(items);
      this.unreadCount.set(items.filter((n) => !n.isRead).length);
    });
  }

  markRead(n: Notification, event: Event): void {
    event.stopPropagation();
    if (n.isRead) {
      return;
    }
    this.notificationService.markRead(n.id).subscribe(() => this.load());
  }

  markAll(event: Event): void {
    event.stopPropagation();
    this.notificationService.markAllRead().subscribe(() => this.load());
  }
}
