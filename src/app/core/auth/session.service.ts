import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONSTANTS } from '../constants/app.constants';
import { UserSummary } from '../models/auth.models';
import { TokenService } from './token.service';
import {
  hasTechnicianTicketWorkflowRole,
  isLeaderRole,
  isTechnicianRole,
} from '../../shared/utils/user-role.util';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly tokenService = inject(TokenService);

  private readonly currentUserSignal = signal<UserSummary | null>(this.loadUser());

  readonly currentUser = this.currentUserSignal.asReadonly();

  /** Lee el token en cada llamada (no usar computed: el token no es un signal). */
  isAuthenticated(): boolean {
    return !!this.tokenService.getAccessToken() && !this.tokenService.isExpired();
  }

  readonly isMasterAdmin = computed(
    () => this.currentUserSignal()?.isMasterAdmin === true || this.tokenService.isMasterAdminFromToken(),
  );

  readonly isTechnician = computed(() => isTechnicianRole(this.currentUserSignal()?.roleName));

  readonly isLeader = computed(() => isLeaderRole(this.currentUserSignal()?.roleName));

  /** Técnico o Leader: mismo flujo operativo en tickets. */
  readonly hasTechnicianTicketWorkflow = computed(() =>
    hasTechnicianTicketWorkflowRole(this.currentUserSignal()?.roleName),
  );

  readonly isAdmin = computed(() => {
    if (this.isMasterAdmin()) {
      return true;
    }
    const role = this.normalizeRoleName(this.currentUserSignal()?.roleName);
    return role === 'admin' || role === 'administrador';
  });

  /** Rol solicitante (Usuario/User): solo Mis Tickets en el menú. */
  readonly isEndUser = computed(() => {
    if (this.isMasterAdmin() || this.isTechnician() || this.isLeader()) {
      return false;
    }
    const role = this.normalizeRoleName(this.currentUserSignal()?.roleName);
    return role === 'usuario' || role === 'user';
  });

  private normalizeRoleName(roleName: string | undefined): string {
    return (roleName ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  setUser(user: UserSummary): void {
    sessionStorage.setItem(APP_CONSTANTS.userStorageKey, JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  clear(): void {
    sessionStorage.removeItem(APP_CONSTANTS.userStorageKey);
    this.currentUserSignal.set(null);
  }

  hydrateFromStorage(): void {
    this.currentUserSignal.set(this.loadUser());
  }

  private loadUser(): UserSummary | null {
    const raw = sessionStorage.getItem(APP_CONSTANTS.userStorageKey);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as UserSummary;
    } catch {
      return null;
    }
  }
}
