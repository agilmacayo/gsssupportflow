import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isAppRouteDisabled } from '../config/feature-flags';
import { SessionService } from '../auth/session.service';

export const featureDisabledGuard: CanActivateFn = (route) => {
  const segment = route.routeConfig?.path;
  if (segment && isAppRouteDisabled(segment)) {
    const sessionService = inject(SessionService);
    const target = sessionService.isEndUser() ? '/app/tickets/my' : '/app/dashboard';
    return inject(Router).createUrlTree([target]);
  }
  return true;
};
