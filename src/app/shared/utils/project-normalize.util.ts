import {
  BoardColumn,
  ProjectDetail,
  ProjectParticipant,
  SubTask,
  TaskAttachment,
  TaskComment,
  TaskCommentAttachment,
  TaskItem,
} from '../../core/models/project.models';

function mapProjectParticipant(raw: unknown): ProjectParticipant {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    userId: Number(r['userId'] ?? r['UserId'] ?? 0),
    userName: String(r['userName'] ?? r['UserName'] ?? ''),
    roleName: String(r['roleName'] ?? r['RoleName'] ?? ''),
  };
}

function mapSubTask(raw: unknown): SubTask {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    title: String(r['title'] ?? r['Title'] ?? ''),
    isCompleted: Boolean(r['isCompleted'] ?? r['IsCompleted'] ?? false),
  };
}

export function mapTaskCommentAttachment(raw: unknown): TaskCommentAttachment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    taskCommentId: Number(r['taskCommentId'] ?? r['TaskCommentId'] ?? 0),
    fileName: String(r['fileName'] ?? r['FileName'] ?? ''),
    contentType: String(r['contentType'] ?? r['ContentType'] ?? ''),
    fileSize: Number(r['fileSize'] ?? r['FileSize'] ?? 0),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    previewUrl: (r['previewUrl'] ?? r['PreviewUrl'] ?? undefined) as string | undefined,
    downloadUrl: (r['downloadUrl'] ?? r['DownloadUrl'] ?? undefined) as string | undefined,
  };
}

export function mapTaskComment(raw: unknown): TaskComment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const replies = r['replies'] ?? r['Replies'];
  const attachments = r['attachments'] ?? r['Attachments'];
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    taskId: Number(r['taskId'] ?? r['TaskId'] ?? 0) || undefined,
    parentCommentId: (r['parentCommentId'] ?? r['ParentCommentId'] ?? null) as number | null,
    userId: Number(r['userId'] ?? r['UserId'] ?? 0),
    userName: String(r['userName'] ?? r['UserName'] ?? ''),
    content: String(r['content'] ?? r['Content'] ?? ''),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? ''),
    updatedAt: (r['updatedAt'] ?? r['UpdatedAt'] ?? null) as string | null,
    isDeleted: Boolean(r['isDeleted'] ?? r['IsDeleted'] ?? false),
    canEdit: (r['canEdit'] ?? r['CanEdit']) as boolean | undefined,
    canDelete: (r['canDelete'] ?? r['CanDelete']) as boolean | undefined,
    attachments: Array.isArray(attachments) ? attachments.map(mapTaskCommentAttachment) : [],
    replies: Array.isArray(replies) ? replies.map(mapTaskComment) : [],
  };
}

function buildTaskCommentTree(flat: TaskComment[]): TaskComment[] {
  if (!flat.length) {
    return [];
  }

  const nodes = new Map<number, TaskComment>();
  for (const item of flat) {
    nodes.set(item.id, { ...item, replies: [] });
  }

  const roots: TaskComment[] = [];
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

/** Acepta árbol anidado o lista plana desde la API. */
export function normalizeTaskComments(items: TaskComment[] | null | undefined): TaskComment[] {
  if (!items?.length) {
    return [];
  }
  const mapped = items.map((item) => mapTaskComment(item));
  const hasNested = mapped.some((c) => (c.replies?.length ?? 0) > 0);
  return hasNested ? mapped : buildTaskCommentTree(mapped);
}

export function mapTaskAttachment(raw: unknown): TaskAttachment {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const taskId = Number(r['taskId'] ?? r['TaskItemId'] ?? r['taskItemId'] ?? 0);
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    taskId,
    fileName: String(r['fileName'] ?? r['FileName'] ?? ''),
    contentType: String(r['contentType'] ?? r['ContentType'] ?? ''),
    fileSize: Number(r['fileSize'] ?? r['FileSize'] ?? 0),
    createdAt: String(r['createdAt'] ?? r['CreatedAt'] ?? r['uploadedAt'] ?? r['UploadedAt'] ?? ''),
    previewUrl: (r['previewUrl'] ?? r['PreviewUrl'] ?? undefined) as string | undefined,
    downloadUrl: (r['downloadUrl'] ?? r['DownloadUrl'] ?? undefined) as string | undefined,
  };
}

function mapTaskItem(raw: unknown): TaskItem {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const subTasks = r['subTasks'] ?? r['SubTasks'];
  const comments = r['comments'] ?? r['Comments'];
  const labels = r['labels'] ?? r['Labels'];
  const attachments = r['attachments'] ?? r['Attachments'];
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    projectId: Number(r['projectId'] ?? r['ProjectId'] ?? 0),
    boardColumnId: Number(r['boardColumnId'] ?? r['BoardColumnId'] ?? 0),
    title: String(r['title'] ?? r['Title'] ?? ''),
    description: (r['description'] ?? r['Description'] ?? undefined) as string | undefined,
    responsibleUserId: (r['responsibleUserId'] ?? r['ResponsibleUserId'] ?? undefined) as number | undefined,
    responsibleUserName: (r['responsibleUserName'] ?? r['ResponsibleUserName'] ?? undefined) as
      | string
      | undefined,
    ticketPriorityId: (r['ticketPriorityId'] ?? r['TicketPriorityId'] ?? undefined) as number | undefined,
    ticketPriorityName: (r['ticketPriorityName'] ?? r['TicketPriorityName'] ?? undefined) as
      | string
      | undefined,
    dueDate: (r['dueDate'] ?? r['DueDate'] ?? undefined) as string | undefined,
    sortOrder: Number(r['sortOrder'] ?? r['SortOrder'] ?? 0),
    subTasks: Array.isArray(subTasks) ? subTasks.map(mapSubTask) : [],
    comments: Array.isArray(comments) ? comments.map(mapTaskComment) : [],
    attachmentPreviewUrl: (r['attachmentPreviewUrl'] ?? r['AttachmentPreviewUrl'] ?? undefined) as
      | string
      | undefined,
    attachments: Array.isArray(attachments) ? attachments.map(mapTaskAttachment) : [],
    commentCount: (r['commentCount'] ?? r['CommentCount'] ?? undefined) as number | undefined,
    labels: Array.isArray(labels)
      ? labels.map((l) => {
          const row = l as Record<string, unknown>;
          return {
            id: Number(row['id'] ?? row['Id'] ?? 0),
            name: String(row['name'] ?? row['Name'] ?? ''),
            color: (row['color'] ?? row['Color'] ?? undefined) as string | undefined,
          };
        })
      : [],
  };
}

function mapBoardColumn(raw: unknown): BoardColumn {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const tasks = r['tasks'] ?? r['Tasks'];
  return {
    id: Number(r['id'] ?? r['Id'] ?? 0),
    name: String(r['name'] ?? r['Name'] ?? ''),
    sortOrder: Number(r['sortOrder'] ?? r['SortOrder'] ?? 0),
    tasks: Array.isArray(tasks) ? tasks.map(mapTaskItem) : [],
  };
}

export function normalizeProjectDetail(raw: ProjectDetail): ProjectDetail {
  const columns = (raw.columns ?? []).map(mapBoardColumn).sort((a, b) => a.sortOrder - b.sortOrder);
  for (const col of columns) {
    col.tasks.sort((a, b) => a.sortOrder - b.sortOrder);
  }
  const participantsRaw = (raw as unknown as Record<string, unknown>)['participants']
    ?? (raw as unknown as Record<string, unknown>)['Participants'];
  const participants = Array.isArray(participantsRaw)
    ? participantsRaw.map(mapProjectParticipant)
    : (raw.participants ?? []);
  return { ...raw, columns, participants };
}

export function normalizeTaskItem(raw: TaskItem): TaskItem {
  return mapTaskItem(raw);
}

/** Asigna tareas del listado plano a las columnas del tablero por boardColumnId. */
export function mergeTasksIntoColumns(columns: BoardColumn[], tasks: TaskItem[]): BoardColumn[] {
  const cols = columns.map((c) => ({ ...c, tasks: [] as TaskItem[] }));
  const colById = new Map(cols.map((c) => [c.id, c]));
  for (const task of tasks) {
    const normalized = mapTaskItem(task);
    const col = colById.get(normalized.boardColumnId);
    if (col) {
      col.tasks.push(normalized);
    }
  }
  for (const col of cols) {
    col.tasks.sort((a, b) => a.sortOrder - b.sortOrder);
  }
  return cols.sort((a, b) => a.sortOrder - b.sortOrder);
}
