import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Notification } from '../models/notification.models';
import { mapNotification } from '../../shared/utils/notification-normalize.util';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly api = inject(ApiClientService);

  getAll(): Observable<Notification[]> {
    return this.api.get<Notification[]>('/notifications').pipe(
      this.api.unwrap$(),
      map((list) => (list ?? []).map((item) => mapNotification(item))),
    );
  }

  markRead(id: number): Observable<boolean> {
    return this.api.post<boolean>(`/notifications/${id}/read`, {}).pipe(this.api.unwrap$());
  }

  markAllRead(): Observable<number> {
    return this.api.post<number>('/notifications/read-all', {}).pipe(this.api.unwrap$());
  }
}
