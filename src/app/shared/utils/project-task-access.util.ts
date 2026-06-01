import { SessionService } from '../../core/auth/session.service';
import { PermissionService } from '../../core/services/permission.service';

/** Crear, editar o eliminar tareas (no aplica a técnicos). */
export function canManageProjectTasks(
  permissionService: PermissionService,
  sessionService: SessionService,
): boolean {
  if (sessionService.isMasterAdmin()) {
    return true;
  }
  if (sessionService.isTechnician()) {
    return false;
  }
  return permissionService.hasPermission('Projects.Edit');
}

/** Mover tareas en el tablero (técnicos: hasta Revisión, no a Completado). */
export function canMoveProjectTasks(
  permissionService: PermissionService,
  sessionService: SessionService,
): boolean {
  if (sessionService.isMasterAdmin()) {
    return true;
  }
  return permissionService.hasPermission('Projects.Edit');
}

/** Comentar y responder en tareas (incluye técnicos con Projects.Edit). */
export function canParticipateInProjectTasks(
  permissionService: PermissionService,
  sessionService: SessionService,
): boolean {
  if (sessionService.isMasterAdmin()) {
    return true;
  }
  return permissionService.hasPermission('Projects.Edit');
}
