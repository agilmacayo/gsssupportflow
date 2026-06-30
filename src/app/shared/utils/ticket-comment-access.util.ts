import { TicketComment } from '../../core/models/ticket.models';

export interface TicketCommentAccessContext {
  currentUserId: number | null;
  ticketClosed: boolean;
  canInteractWithTicket: boolean;
  hasCommentPermission: boolean;
  canManageAnyComment: boolean;
}

function apiAllowsEdit(comment: TicketComment): boolean | null {
  if (comment.canEdit === true) {
    return true;
  }
  if (comment.canEdit === false) {
    return false;
  }
  return null;
}

function apiAllowsDelete(comment: TicketComment): boolean | null {
  if (comment.canDelete === true) {
    return true;
  }
  if (comment.canDelete === false) {
    return false;
  }
  return null;
}

function isAuthor(comment: TicketComment, userId: number | null): boolean {
  return userId != null && comment.userId === userId;
}

function baseAllowsModify(ctx: TicketCommentAccessContext): boolean {
  if (ctx.ticketClosed || !ctx.canInteractWithTicket) {
    return false;
  }
  return ctx.hasCommentPermission || ctx.canManageAnyComment;
}

export function canEditTicketComment(comment: TicketComment, ctx: TicketCommentAccessContext): boolean {
  if (comment.isDeleted || ctx.ticketClosed) {
    return false;
  }
  const fromApi = apiAllowsEdit(comment);
  if (fromApi != null) {
    return fromApi;
  }
  if (!baseAllowsModify(ctx)) {
    return false;
  }
  if (ctx.canManageAnyComment) {
    return true;
  }
  return isAuthor(comment, ctx.currentUserId);
}

export function canDeleteTicketComment(comment: TicketComment, ctx: TicketCommentAccessContext): boolean {
  if (comment.isDeleted || ctx.ticketClosed) {
    return false;
  }
  const fromApi = apiAllowsDelete(comment);
  if (fromApi != null) {
    return fromApi;
  }
  if (!baseAllowsModify(ctx)) {
    return false;
  }
  if (ctx.canManageAnyComment) {
    return true;
  }
  return isAuthor(comment, ctx.currentUserId);
}

export function isCommentEdited(comment: TicketComment): boolean {
  if (comment.isDeleted) {
    return false;
  }
  if (!comment.updatedAt) {
    return false;
  }
  return new Date(comment.updatedAt).getTime() > new Date(comment.createdAt).getTime();
}
