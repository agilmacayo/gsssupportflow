import { Injectable } from '@angular/core';
import { jwtDecode } from 'jwt-decode';
import { APP_CONSTANTS } from '../constants/app.constants';

const NAME_IDENTIFIER_CLAIM =
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

interface JwtPayload {
  sub?: string;
  nameid?: string;
  [key: string]: unknown;
}

@Injectable({ providedIn: 'root' })
export class TokenService {
  getAccessToken(): string | null {
    return sessionStorage.getItem(APP_CONSTANTS.tokenStorageKey);
  }

  getRefreshToken(): string | null {
    return sessionStorage.getItem(APP_CONSTANTS.refreshTokenStorageKey);
  }

  getExpiresAt(): string | null {
    return sessionStorage.getItem(APP_CONSTANTS.expiresAtStorageKey);
  }

  getRoleId(): number | null {
    const value = sessionStorage.getItem(APP_CONSTANTS.roleIdStorageKey);
    return value ? Number(value) : null;
  }

  setTokens(accessToken: string, refreshToken: string, expiresAt: string): void {
    sessionStorage.setItem(APP_CONSTANTS.tokenStorageKey, accessToken);
    sessionStorage.setItem(APP_CONSTANTS.refreshTokenStorageKey, refreshToken);
    sessionStorage.setItem(APP_CONSTANTS.expiresAtStorageKey, expiresAt);
  }

  setRoleId(roleId: number): void {
    sessionStorage.setItem(APP_CONSTANTS.roleIdStorageKey, String(roleId));
  }

  clear(): void {
    sessionStorage.removeItem(APP_CONSTANTS.tokenStorageKey);
    sessionStorage.removeItem(APP_CONSTANTS.refreshTokenStorageKey);
    sessionStorage.removeItem(APP_CONSTANTS.expiresAtStorageKey);
    sessionStorage.removeItem(APP_CONSTANTS.userStorageKey);
    sessionStorage.removeItem(APP_CONSTANTS.roleIdStorageKey);
  }

  isExpired(): boolean {
    const expiresAt = this.getExpiresAt();
    if (!expiresAt) {
      return true;
    }
    return new Date(expiresAt).getTime() <= Date.now();
  }

  getUserId(): number | null {
    const token = this.getAccessToken();
    if (!token) {
      return null;
    }
    try {
      const payload = jwtDecode<JwtPayload>(token);
      const raw =
        payload.sub ??
        payload.nameid ??
        payload[NAME_IDENTIFIER_CLAIM];
      if (raw == null || raw === '') {
        return null;
      }
      const id = Number(raw);
      return Number.isFinite(id) ? id : null;
    } catch {
      return null;
    }
  }

  isMasterAdminFromToken(): boolean {
    const token = this.getAccessToken();
    if (!token) {
      return false;
    }
    try {
      const payload = jwtDecode<Record<string, unknown>>(token);
      return payload[APP_CONSTANTS.masterAdminClaim] === 'true' || payload[APP_CONSTANTS.masterAdminClaim] === true;
    } catch {
      return false;
    }
  }
}
