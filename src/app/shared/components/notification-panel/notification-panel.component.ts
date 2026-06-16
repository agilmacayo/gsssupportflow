import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { LucideBell } from '@lucide/angular';
import { interval } from 'rxjs';
import { Notification } from '../../../core/models/notification.models';
import { NotificationService } from '../../../core/services/notification.service';
import { formatDateTimeEs } from '../../utils/display-labels';
import { isTakeCaseNotification } from '../../utils/notification-ticket-parse.util';
import { isTicketPublicId, ticketPublicIdFromApi } from '../../utils/ticket-route.util';

const POLL_INTERVAL_MS = 60_000;

@Component({
  selector: 'app-notification-panel',
  standalone: true,
  imports: [LucideBell],
  templateUrl: './notification-panel.component.html',
  styleUrl: './notification-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationPanelComponent implements OnInit {
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');

  readonly notifications = signal<Notification[]>([]);
  readonly unreadCount = signal(0);
  readonly open = signal(false);
  readonly loading = signal(false);
  readonly loadError = signal(false);
  readonly formatDateTime = formatDateTimeEs;

  ngOnInit(): void {
    this.load();
    interval(POLL_INTERVAL_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (!this.loadError()) {
          this.load();
        }
      });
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
      this.loadError.set(false);
      this.load();
    }
  }

  load(): void {
    this.loading.set(true);
    this.notificationService.getAll().subscribe({
      next: (items) => {
        this.notifications.set(items);
        this.unreadCount.set(items.filter((n) => !n.isRead).length);
        this.loadError.set(false);
        this.loading.set(false);
      },
      error: () => {
        this.notifications.set([]);
        this.unreadCount.set(0);
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  onNotificationClick(n: Notification, event: Event): void {
    event.stopPropagation();
    const navigate = () => this.navigateFromNotification(n);
    if (n.isRead) {
      navigate();
      return;
    }
    this.notificationService.markRead(n.id).subscribe({
      next: () => {
        this.load();
        navigate();
      },
      error: () => navigate(),
    });
  }

  markAll(event: Event): void {
    event.stopPropagation();
    if (!this.unreadCount()) {
      return;
    }
    this.notificationService.markAllRead().subscribe(() => this.load());
  }

  private navigateFromNotification(n: Notification): void {
    this.open.set(false);

    if (isTakeCaseNotification(n.relatedEntityType, n.ticketEvent)) {
      void this.router.navigate(['/app/tickets/take-cases']);
      return;
    }

    const entityType = (n.relatedEntityType ?? '').trim().toLowerCase();
    const navigableTypes = new Set(['ticketdetail', 'ticket']);
    if (!navigableTypes.has(entityType) || !n.relatedEntityId) {
      return;
    }

    const publicId = ticketPublicIdFromApi(n.relatedEntityId);
    if (isTicketPublicId(publicId)) {
      void this.router.navigate(['/app/tickets', publicId]);
    }
  }
}
