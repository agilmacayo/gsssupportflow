export interface Project {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateProject {
  name: string;
  description: string;
}

export interface UpdateProject {
  name: string;
  description: string;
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

export interface TaskComment {
  id: number;
  userId: number;
  userName: string;
  content: string;
  createdAt: string;
}

export interface ProjectDetail {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  columns: BoardColumn[];
}
