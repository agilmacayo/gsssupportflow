import { TicketComment } from '../../core/models/ticket.models';
import { plainTextFromHtml } from '../../pages/tickets/ticket-form/ticket-form.validators';

function withReplies(comment: TicketComment): TicketComment {
  return {
    ...comment,
    replies: (comment.replies ?? []).map(withReplies),
  };
}

/** Construye árbol desde lista plana (parentCommentId). */
export function buildTicketCommentTree(flat: TicketComment[]): TicketComment[] {
  if (!flat.length) {
    return [];
  }

  const nodes = new Map<number, TicketComment>();
  for (const item of flat) {
    nodes.set(item.id, { ...item, replies: [] });
  }

  const roots: TicketComment[] = [];
  for (const item of flat) {
    const node = nodes.get(item.id)!;
    const parentId = item.parentCommentId ?? null;
    if (parentId == null) {
      roots.push(node);
      continue;
    }
    const parent = nodes.get(parentId);
    if (parent) {
      parent.replies!.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function hasNestedReplies(items: TicketComment[]): boolean {
  return items.some((c) => (c.replies?.length ?? 0) > 0);
}

/** Acepta árbol anidado o lista plana desde la API. */
export function normalizeTicketComments(items: TicketComment[] | null | undefined): TicketComment[] {
  if (!items?.length) {
    return [];
  }
  const tree = hasNestedReplies(items) ? items : buildTicketCommentTree(items);
  return tree.map(withReplies);
}

export function flattenTicketComments(tree: TicketComment[]): TicketComment[] {
  const flat: TicketComment[] = [];
  const walk = (nodes: TicketComment[]): void => {
    for (const node of nodes) {
      flat.push(node);
      if (node.replies?.length) {
        walk(node.replies);
      }
    }
  };
  walk(tree);
  return flat;
}

export function countTicketComments(tree: TicketComment[]): number {
  let total = 0;
  const walk = (nodes: TicketComment[]): void => {
    for (const node of nodes) {
      total += 1;
      if (node.replies?.length) {
        walk(node.replies);
      }
    }
  };
  walk(tree);
  return total;
}

/** Texto plano para precargar textarea de edición. */
export function htmlToPlainText(html: string | null | undefined): string {
  return plainTextFromHtml(html);
}

export function contentToCommentHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return '';
  }
  if (/<[a-z][\s\S]*>/i.test(trimmed)) {
    return trimmed;
  }
  const escaped = trimmed
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br>');
  return `<p>${escaped}</p>`;
}
