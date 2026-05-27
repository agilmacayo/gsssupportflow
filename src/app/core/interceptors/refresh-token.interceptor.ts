import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PUBLIC_API_PATHS } from '../constants/app.constants';
import { AuthService } from '../auth/auth.service';
import { TokenService } from '../auth/token.service';

let refreshInFlight = false;

export const refreshTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const tokenService = inject(TokenService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !req.url.startsWith(environment.apiUrl)) {
        return throwError(() => error);
      }

      const path = req.url.replace(environment.apiUrl, '');
      if (PUBLIC_API_PATHS.some((p) => path.startsWith(p)) || path.startsWith('/auth/refresh')) {
        return throwError(() => error);
      }

      if (refreshInFlight) {
        return throwError(() => error);
      }

      refreshInFlight = true;
      return authService.refresh().pipe(
        switchMap(() => {
          refreshInFlight = false;
          const token = tokenService.getAccessToken();
          return next(
            req.clone({
              setHeaders: { Authorization: `Bearer ${token ?? ''}` },
            }),
          );
        }),
        catchError((refreshError) => {
          refreshInFlight = false;
          authService.clearSession();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
