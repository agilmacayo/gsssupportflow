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
    const user = sessionService.currentUser();

    if (tokenService.getAccessToken() && !tokenService.isExpired()) {
      if (user?.permissions?.length) {
        permissionService.setPermissions(user.permissions);
      } else if (roleId) {
        permissionService.loadForRole(roleId).subscribe({
          error: () => permissionService.clear(),
        });
      }
      // Respaldo: permisos en user guardados en sesión aunque el signal aún esté vacío.
      if (!permissionService.permissions().length && user?.permissions?.length) {
        permissionService.setPermissions(user.permissions);
      }
      if (expiresAt) {
        autoRefreshService.schedule(expiresAt);
      }
    }
  };
}
