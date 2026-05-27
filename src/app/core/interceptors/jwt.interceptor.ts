import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { PUBLIC_API_PATHS } from '../constants/app.constants';
import { TokenService } from '../auth/token.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const tokenService = inject(TokenService);
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const path = req.url.replace(environment.apiUrl, '');
  const isPublic = PUBLIC_API_PATHS.some((p) => path.startsWith(p));
  if (isPublic) {
    return next(req);
  }

  const token = tokenService.getAccessToken();
  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
