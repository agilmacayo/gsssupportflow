export interface StructuredNotificationMessage {
  actorName?: string;
  entityTitle?: string;
  entitySummary?: string;
}

/** Normaliza el mensaje (JSON directo o string escapado desde el API). */
export function normalizeNotificationMessage(message: string | null | undefined): string {
  const trimmed = (message ?? '').trim().replace(/^\uFEFF/, '');
  if (!trimmed) {
    return '';
  }
  if (trimmed.startsWith('{')) {
    return trimmed;
  }
  if (trimmed.startsWith('"')) {
    try {
      const inner = JSON.parse(trimmed) as unknown;
      if (typeof inner === 'string') {
        return inner.trim();
      }
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

export function parseStructuredNotificationMessage(
  message: string | null | undefined,
): StructuredNotificationMessage | null {
  const normalized = normalizeNotificationMessage(message);
  if (!normalized.startsWith('{')) {
    return null;
  }

  try {
    const parsed = JSON.parse(normalized) as Record<string, unknown>;
    const actorName = readString(parsed['actorName'] ?? parsed['ActorName']);
    const entityTitle = readString(parsed['entityTitle'] ?? parsed['EntityTitle']);
    const entitySummary = readString(parsed['entitySummary'] ?? parsed['EntitySummary']);
    if (!actorName && !entityTitle && !entitySummary) {
      return null;
    }
    return { actorName, entityTitle, entitySummary };
  } catch {
    return null;
  }
}

export function extractProjectId(value?: string | null): number {
  if (!value) {
    return 0;
  }
  const match = value.match(/proyecto\s*#(\d+)/i);
  return match?.[1] ? Number(match[1]) : 0;
}

export function extractProjectIdFromNotificationMessage(message: string | null | undefined): number {
  const structured = parseStructuredNotificationMessage(message);
  const candidates = [structured?.entitySummary, structured?.entityTitle, normalizeNotificationMessage(message)];
  for (const candidate of candidates) {
    const projectId = extractProjectId(candidate);
    if (projectId > 0) {
      return projectId;
    }
  }
  return 0;
}

export function extractProjectIdFromNotificationFields(
  title: string,
  message: string | null | undefined,
  relatedEntityType?: string,
  relatedEntityId?: string,
): number {
  const entityType = (relatedEntityType ?? '').trim().toLowerCase();

  if (entityType === 'project') {
    const projectId = Number(relatedEntityId);
    if (projectId > 0) {
      return projectId;
    }
  }

  const fromRelated = parseProjectTaskRelatedId(relatedEntityId);
  if (fromRelated) {
    return fromRelated.projectId;
  }

  const titleLower = title.trim().toLowerCase();
  if (titleLower.includes('tarea asignada') || entityType === 'projecttask' || entityType === 'taskitem') {
    const fromMessage = extractProjectIdFromNotificationMessage(message);
    if (fromMessage > 0) {
      return fromMessage;
    }
  }

  return 0;
}

export function parseProjectTaskRelatedId(
  relatedEntityId?: string,
): { projectId: number; taskId: number } | null {
  const raw = relatedEntityId?.trim();
  if (!raw) {
    return null;
  }

  const [projectPart, taskPart] = raw.split(':');
  const projectId = Number(projectPart);
  const taskId = Number(taskPart);
  if (projectId > 0 && taskId > 0) {
    return { projectId, taskId };
  }

  return null;
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
