import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import {
  ChangeMyPasswordRequest,
  ChangePasswordRequest,
  ConfirmEmailRequest,
  LoginRequest,
  LoginResponse,
  RecoverPasswordRequest,
  RefreshTokenRequest,
  ResendEmailConfirmationRequest,
  UserSummary,
} from '../models/auth.models';
import { ApiClientService } from '../services/api-client.service';
import { PermissionService } from '../services/permission.service';
import { UserService } from '../services/user.service';
import { SessionService } from './session.service';
import { TokenService } from './token.service';
import { AutoRefreshService } from './auto-refresh.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClientService);
  private readonly tokenService = inject(TokenService);
  private readonly sessionService = inject(SessionService);
  private readonly permissionService = inject(PermissionService);
  private readonly userService = inject(UserService);
  private readonly autoRefreshService = inject(AutoRefreshService);
  private readonly router = inject(Router);

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.api.post<LoginResponse>('/auth/login', request).pipe(
      this.api.unwrap$(),
      switchMap((response) => this.persistSession(response)),
    );
  }

  refresh(): Observable<LoginResponse> {
    const refreshToken = this.tokenService.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token');
    }
    const body: RefreshTokenRequest = { refreshToken };
    return this.api.post<LoginResponse>('/auth/refresh', body).pipe(
      this.api.unwrap$(),
      switchMap((response) => this.persistSession(response)),
    );
  }

  logout(): Observable<boolean> {
    const refreshToken = this.tokenService.getRefreshToken();
    const body: RefreshTokenRequest = { refreshToken: refreshToken ?? '' };
    return this.api.post<boolean>('/auth/logout', body).pipe(
      this.api.unwrap$(),
      tap(() => this.clearSession()),
    );
  }

  getMe(): Observable<UserSummary> {
    return this.api.get<UserSummary>('/auth/me').pipe(
      this.api.unwrap$(),
      map((user) => this.normalizeUserSummary(user)),
    );
  }

  changeMyPassword(request: ChangeMyPasswordRequest): Observable<boolean> {
    return this.api.put<boolean>('/auth/change-my-password', request).pipe(this.api.unwrap$());
  }

  recoverPassword(request: RecoverPasswordRequest): Observable<boolean> {
    return this.api.post<boolean>('/auth/recover-password', request).pipe(this.api.unwrap$());
  }

  changePassword(request: ChangePasswordRequest): Observable<boolean> {
    return this.api.post<boolean>('/auth/change-password', request).pipe(this.api.unwrap$());
  }

  confirmEmail(request: ConfirmEmailRequest): Observable<boolean> {
    return this.api.post<boolean>('/auth/confirm-email', request).pipe(this.api.unwrap$());
  }

  resendEmailConfirmation(request: ResendEmailConfirmationRequest): Observable<boolean> {
    return this.api.post<boolean>('/auth/resend-email-confirmation', request).pipe(this.api.unwrap$());
  }

  clearSession(): void {
    this.autoRefreshService.stop();
    this.permissionService.clear();
    this.tokenService.clear();
    this.sessionService.clear();
    void this.router.navigate(['/login']);
  }

  syncSessionUser(user: UserSummary): void {
    this.sessionService.setUser(this.normalizeUserSummary(user));
  }

  private normalizeUserSummary(raw: UserSummary): UserSummary {
    const r = raw as UserSummary & Record<string, unknown>;
    const firstName = String(r.firstName ?? r['FirstName'] ?? '').trim();
    const lastName = String(r.lastName ?? r['LastName'] ?? '').trim();
    const fullName =
      String(r.fullName ?? r['FullName'] ?? '').trim() ||
      `${firstName} ${lastName}`.trim() ||
      String(r.username ?? r['Username'] ?? '');
    return {
      id: Number(r.id ?? r['Id'] ?? 0),
      username: String(r.username ?? r['Username'] ?? ''),
      email: String(r.email ?? r['Email'] ?? ''),
      firstName,
      lastName,
      phone: (r.phone ?? r['Phone'] ?? undefined) as string | undefined,
      emailConfirmed: Boolean(r.emailConfirmed ?? r['EmailConfirmed'] ?? false),
      fullName,
      roleId: Number(r.roleId ?? r['RoleId'] ?? 0) || undefined,
      roleName: String(r.roleName ?? r['RoleName'] ?? ''),
      isMasterAdmin: Boolean(r.isMasterAdmin ?? r['IsMasterAdmin'] ?? false),
      profilePhotoUrl: (r.profilePhotoUrl ?? r['ProfilePhotoUrl'] ?? undefined) as string | undefined,
      permissions: (r.permissions ?? r['Permissions'] ?? undefined) as string[] | undefined,
    };
  }

  private persistSession(response: LoginResponse): Observable<LoginResponse> {
    this.tokenService.setTokens(response.accessToken, response.refreshToken, response.expiresAt);
    this.sessionService.setUser(this.normalizeUserSummary(response.user));
    this.autoRefreshService.schedule(response.expiresAt);
    const roleId = response.user.roleId;
    if (roleId) {
      this.tokenService.setRoleId(roleId);
    }

    if (response.user.permissions?.length) {
      this.permissionService.setPermissions(response.user.permissions);
      return of(response);
    }

    if (roleId) {
      return this.permissionService.loadForRole(roleId).pipe(
        map(() => response),
        catchError(() => of(response)),
      );
    }

    const userId = response.user.id;
    return this.userService.getById(userId).pipe(
      switchMap((user) => {
        this.tokenService.setRoleId(user.roleId);
        return this.permissionService.loadForRole(user.roleId).pipe(
          map(() => response),
          // Usuarios no admin pueden no tener acceso a consulta de permisos.
          catchError(() => of(response)),
        );
      }),
      // No bloquear login si /users/{id} retorna 403 para perfiles no admin.
      catchError(() => of(response)),
    );
  }
}
