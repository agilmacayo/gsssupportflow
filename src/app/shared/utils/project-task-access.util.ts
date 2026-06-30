import { SessionService } from '../../core/auth/session.service';
import { PermissionService } from '../../core/services/permission.service';

/** Crear, editar o eliminar tareas (no aplica a técnicos puros). */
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
  return (
    permissionService.hasPermission('Projects.Edit') ||
    permissionService.hasPermission('Projects.Create') ||
    permissionService.hasPermission('Projects.Delete')
  );
}

/** Editar/eliminar tareas fuera de Pendiente (líder y admin). */
export function canManageProjectTasksInAnyColumn(sessionService: SessionService): boolean {
  return (
    sessionService.isMasterAdmin() || sessionService.isAdmin() || sessionService.isLeader()
  );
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

/** Marcar subtareas como completadas (técnicos y participantes con Projects.Edit). */
export function canCompleteProjectSubTasks(
  permissionService: PermissionService,
  sessionService: SessionService,
): boolean {
  return canParticipateInProjectTasks(permissionService, sessionService);
}
