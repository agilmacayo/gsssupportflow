import { Injectable, inject, signal } from '@angular/core';
import { NgxPermissionsService } from 'ngx-permissions';
import { Observable, map, tap } from 'rxjs';
import { RolePermission } from '../models/user.models';
import { ApiClientService } from './api-client.service';
import { SessionService } from '../auth/session.service';
import { isTechnicianRole } from '../../shared/utils/user-role.util';

@Injectable({ providedIn: 'root' })
export class PermissionService {
  private readonly api = inject(ApiClientService);
  private readonly sessionService = inject(SessionService);
  private readonly ngxPermissions = inject(NgxPermissionsService);

  readonly permissions = signal<string[]>([]);

  hasPermission(key: string): boolean {
    if (this.sessionService.isMasterAdmin()) {
      return true;
    }
    const target = this.normalizeKey(key);
    if (
      (target === 'notifications.view' || target === 'notifications.edit') &&
      isTechnicianRole(this.sessionService.currentUser()?.roleName)
    ) {
      return true;
    }
    return this.permissions().some((p) => this.normalizeKey(p) === target);
  }

  private normalizeKey(key: string): string {
    return key.trim().toLowerCase();
  }

  setPermissions(keys: string[]): void {
    this.permissions.set(keys);
    this.ngxPermissions.loadPermissions(keys);
  }

  loadForRole(roleId: number): Observable<void> {
    return this.api.get<RolePermission[]>(`/users/roles/${roleId}/permissions`).pipe(
      this.api.unwrap$(),
      tap((items) => {
        const keys = items.map((p) => `${p.moduleCode}.${p.actionCode}`);
        this.setPermissions(keys);
      }),
      map(() => void 0),
    );
  }

  clear(): void {
    this.permissions.set([]);
    this.ngxPermissions.flushPermissions();
  }
}
