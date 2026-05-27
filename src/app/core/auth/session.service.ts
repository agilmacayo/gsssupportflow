import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONSTANTS } from '../constants/app.constants';
import { UserSummary } from '../models/auth.models';
import { TokenService } from './token.service';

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
