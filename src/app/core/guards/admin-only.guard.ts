import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';

export const adminOnlyGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  if (session.isAdmin()) {
    return true;
  }
  return inject(Router).createUrlTree(['/app/dashboard']);
};
