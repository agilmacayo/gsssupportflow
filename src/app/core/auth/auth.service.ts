import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, switchMap, tap } from 'rxjs';
import {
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
    return this.api.get<UserSummary>('/auth/me').pipe(this.api.unwrap$());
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

  private persistSession(response: LoginResponse): Observable<LoginResponse> {
    this.tokenService.setTokens(response.accessToken, response.refreshToken, response.expiresAt);
    this.sessionService.setUser(response.user);
    this.autoRefreshService.schedule(response.expiresAt);
    const userId = response.user.id;
    return this.userService.getById(userId).pipe(
      switchMap((user) => {
        this.tokenService.setRoleId(user.roleId);
        return this.permissionService.loadForRole(user.roleId).pipe(map(() => response));
      }),
    );
  }
}
