import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { TokenService } from '../auth/token.service';

export const guestGuard: CanActivateFn = () => {
  const sessionService = inject(SessionService);
  const tokenService = inject(TokenService);
  const router = inject(Router);

  if (sessionService.isAuthenticated() && !tokenService.isExpired()) {
    return router.createUrlTree(['/app/dashboard']);
  }

  return true;
};
