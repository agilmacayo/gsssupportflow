import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { PermissionService } from '../services/permission.service';

export const permissionGuard: CanActivateFn = (route) => {
  const permissionService = inject(PermissionService);
  const sessionService = inject(SessionService);
  const router = inject(Router);
  const required = route.data['permissions'] as string[] | undefined;

  if (!required?.length) {
    return true;
  }

  if (sessionService.isMasterAdmin()) {
    return true;
  }

  const allowed = required.some((p) => permissionService.hasPermission(p));
  return allowed ? true : router.createUrlTree(['/app/dashboard']);
};
