export interface ProjectParticipant {
  userId: number;
  userName: string;
  roleName: string;
}

export interface ProjectParticipantCandidate {
  id: number;
  firstName: string;
  lastName: string;
  username: string;
  roleName: string;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  participants?: ProjectParticipant[];
}

export interface CreateProject {
  name: string;
  description: string;
  participantUserIds?: number[];
}

export interface UpdateProject {
  name: string;
  description: string;
  participantUserIds?: number[];
}

export interface BoardColumn {
  id: number;
  name: string;
  sortOrder: number;
  tasks: TaskItem[];
}

export interface BoardColumnSummary {
  id: number;
  name: string;
  sortOrder: number;
}

export interface CreateBoardColumn {
  name: string;
  sortOrder: number;
}

export interface TaskLabel {
  id: number;
  name: string;
  color?: string;
}

export interface TaskItem {
  id: number;
  projectId: number;
  boardColumnId: number;
  title: string;
  description?: string;
  responsibleUserId?: number;
  responsibleUserName?: string;
  ticketPriorityId?: number;
  ticketPriorityName?: string;
  dueDate?: string;
  sortOrder: number;
  subTasks: SubTask[];
  comments: TaskComment[];
  /** Vista previa de adjunto (imagen) en la tarjeta */
  attachmentPreviewUrl?: string;
  attachments?: TaskAttachment[];
  commentCount?: number;
  labels?: TaskLabel[];
}

export interface CreateTaskItem {
  boardColumnId: number;
  title: string;
  description?: string;
  responsibleUserId?: number;
  ticketPriorityId?: number;
  dueDate?: string;
}

export interface UpdateTaskItem {
  boardColumnId: number;
  title: string;
  description?: string;
  responsibleUserId?: number;
  ticketPriorityId?: number;
  dueDate?: string;
}

export interface MoveTaskItem {
  boardColumnId: number;
  sortOrder: number;
}

export interface SubTask {
  id: number;
  title: string;
  isCompleted: boolean;
}

export interface TaskCommentAttachment {
  id: number;
  taskCommentId: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface TaskComment {
  id: number;
  taskId?: number;
  parentCommentId?: number | null;
  userId: number;
  userName: string;
  content: string;
  createdAt: string;
  updatedAt?: string | null;
  isDeleted?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  replyCount?: number;
  attachments?: TaskCommentAttachment[];
  replies?: TaskComment[];
}

export interface CreateTaskComment {
  content: string;
  parentCommentId?: number | null;
}

export interface UpdateTaskComment {
  content: string;
}

export interface TaskAttachment {
  id: number;
  taskId: number;
  fileName: string;
  contentType: string;
  fileSize: number;
  createdAt: string;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface ProjectDetail {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  participants?: ProjectParticipant[];
  columns: BoardColumn[];
}
