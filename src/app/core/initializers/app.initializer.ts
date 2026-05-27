import { inject } from '@angular/core';
import { AutoRefreshService } from '../auth/auto-refresh.service';
import { SessionService } from '../auth/session.service';
import { TokenService } from '../auth/token.service';
import { PermissionService } from '../services/permission.service';

export function appInitializer(): () => void {
  const sessionService = inject(SessionService);
  const tokenService = inject(TokenService);
  const permissionService = inject(PermissionService);
  const autoRefreshService = inject(AutoRefreshService);

  return () => {
    sessionService.hydrateFromStorage();
    const expiresAt = tokenService.getExpiresAt();
    const roleId = tokenService.getRoleId();

    if (tokenService.getAccessToken() && !tokenService.isExpired()) {
      if (roleId) {
        permissionService.loadForRole(roleId);
      }
      if (expiresAt) {
        autoRefreshService.schedule(expiresAt);
      }
    }
  };
}
