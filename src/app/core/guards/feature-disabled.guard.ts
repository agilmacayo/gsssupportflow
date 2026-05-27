import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isAppRouteDisabled } from '../config/feature-flags';

export const featureDisabledGuard: CanActivateFn = (route) => {
  const segment = route.routeConfig?.path;
  if (segment && isAppRouteDisabled(segment)) {
    return inject(Router).createUrlTree(['/app/dashboard']);
  }
  return true;
};
