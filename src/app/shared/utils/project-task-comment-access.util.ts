import { TaskComment } from '../../core/models/project.models';

export interface ProjectTaskCommentAccessContext {
  currentUserId: number | null;
  /** Usuario con permiso de gestión de tareas del proyecto (no técnico). */
  canModifyProject: boolean;
  isMasterAdmin?: boolean;
  isTechnician?: boolean;
}

function fallbackAllowsModify(comment: TaskComment, ctx: ProjectTaskCommentAccessContext): boolean {
  if (!ctx.canModifyProject) {
    return false;
  }
  if (ctx.isMasterAdmin) {
    return true;
  }
  return isAuthor(comment, ctx.currentUserId);
}

function apiFlag(value: boolean | undefined): boolean | null {
  if (value === true) {
    return true;
  }
  if (value === false) {
    return false;
  }
  return null;
}

function isAuthor(comment: TaskComment, userId: number | null): boolean {
  return userId != null && comment.userId === userId;
}

export function canEditTaskComment(
  comment: TaskComment,
  ctx: ProjectTaskCommentAccessContext,
): boolean {
  if (comment.isDeleted) {
    return false;
  }
  if (ctx.isTechnician) {
    return isAuthor(comment, ctx.currentUserId);
  }
  const fromApi = apiFlag(comment.canEdit);
  if (fromApi != null) {
    return fromApi;
  }
  return fallbackAllowsModify(comment, ctx);
}

export function canDeleteTaskComment(
  comment: TaskComment,
  ctx: ProjectTaskCommentAccessContext,
): boolean {
  if (comment.isDeleted) {
    return false;
  }
  if (ctx.isTechnician) {
    return isAuthor(comment, ctx.currentUserId);
  }
  const fromApi = apiFlag(comment.canDelete);
  if (fromApi != null) {
    return fromApi;
  }
  return fallbackAllowsModify(comment, ctx);
}

export function isTaskCommentEdited(comment: TaskComment): boolean {
  if (comment.isDeleted) {
    return false;
  }
  if (!comment.updatedAt) {
    return false;
  }
  return new Date(comment.updatedAt).getTime() > new Date(comment.createdAt).getTime();
}
