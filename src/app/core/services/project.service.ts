import { Injectable, inject } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import {
  BoardColumnSummary,
  CreateBoardColumn,
  CreateProject,
  CreateTaskComment,
  CreateTaskItem,
  MoveTaskItem,
  Project,
  ProjectDetail,
  ProjectParticipantCandidate,
  SubTask,
  TaskAttachment,
  TaskComment,
  TaskCommentAttachment,
  TaskItem,
  UpdateProject,
  UpdateTaskComment,
  UpdateTaskItem,
} from '../models/project.models';
import {
  mapTaskAttachment,
  mapTaskComment,
  mapTaskCommentAttachment,
  normalizeProjectDetail,
  normalizeTaskComments,
  normalizeTaskItem,
} from '../../shared/utils/project-normalize.util';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly api = inject(ApiClientService);

  getAll(): Observable<Project[]> {
    return this.api.get<Project[]>('/projects').pipe(this.api.unwrap$());
  }

  getParticipantCandidates(): Observable<ProjectParticipantCandidate[]> {
    return this.api
      .get<ProjectParticipantCandidate[]>('/projects/participant-candidates')
      .pipe(this.api.unwrap$());
  }

  getById(id: number): Observable<ProjectDetail> {
    return this.api.get<ProjectDetail>(`/projects/${id}`).pipe(
      this.api.unwrap$(),
      map((detail) => normalizeProjectDetail(detail)),
    );
  }

  getTasksByProject(projectId: number): Observable<TaskItem[]> {
    return this.api.get<TaskItem[]>(`/projects/${projectId}/tasks`).pipe(
      this.api.unwrap$(),
      map((tasks) => (tasks ?? []).map((task) => normalizeTaskItem(task))),
    );
  }

  getTaskById(taskId: number): Observable<TaskItem> {
    return this.api.get<TaskItem>(`/projects/tasks/${taskId}`).pipe(
      this.api.unwrap$(),
      map((task) => normalizeTaskItem(task)),
    );
  }

  create(dto: CreateProject): Observable<Project> {
    return this.api.post<Project>('/projects', dto).pipe(this.api.unwrap$());
  }

  update(id: number, dto: UpdateProject): Observable<Project> {
    return this.api.put<Project>(`/projects/${id}`, dto).pipe(this.api.unwrap$());
  }

  delete(id: number): Observable<boolean> {
    return this.api.delete<boolean>(`/projects/${id}`).pipe(this.api.unwrap$());
  }

  createTask(projectId: number, dto: CreateTaskItem): Observable<TaskItem> {
    return this.api.post<TaskItem>(`/projects/${projectId}/tasks`, dto).pipe(
      this.api.unwrap$(),
      map((task) => normalizeTaskItem(task)),
    );
  }

  updateTask(taskId: number, dto: UpdateTaskItem): Observable<TaskItem> {
    return this.api.put<TaskItem>(`/projects/tasks/${taskId}`, dto).pipe(
      this.api.unwrap$(),
      map((task) => normalizeTaskItem(task)),
    );
  }

  moveTask(taskId: number, dto: MoveTaskItem): Observable<TaskItem> {
    return this.api.patch<TaskItem>(`/projects/tasks/${taskId}/move`, dto).pipe(
      this.api.unwrap$(),
      map((task) => normalizeTaskItem(task)),
    );
  }

  deleteTask(taskId: number): Observable<boolean> {
    return this.api.delete<boolean>(`/projects/tasks/${taskId}`).pipe(this.api.unwrap$());
  }

  createSubTask(taskId: number, title: string): Observable<SubTask> {
    return this.api.post<SubTask>(`/projects/tasks/${taskId}/subtasks`, { title }).pipe(this.api.unwrap$());
  }

  updateSubTask(subTaskId: number, title: string, isCompleted: boolean): Observable<SubTask> {
    return this.api
      .put<SubTask>(`/projects/subtasks/${subTaskId}`, { title, isCompleted })
      .pipe(this.api.unwrap$());
  }

  deleteSubTask(subTaskId: number): Observable<boolean> {
    return this.api.delete<boolean>(`/projects/subtasks/${subTaskId}`).pipe(this.api.unwrap$());
  }

  getTaskComments(taskId: number): Observable<TaskComment[]> {
    return this.api.get<TaskComment[]>(`/projects/tasks/${taskId}/comments`).pipe(
      this.api.unwrap$(),
      map((list) => normalizeTaskComments(list ?? [])),
    );
  }

  addTaskComment(taskId: number, dto: CreateTaskComment): Observable<TaskComment> {
    return this.api.post<TaskComment>(`/projects/tasks/${taskId}/comments`, dto).pipe(
      this.api.unwrap$(),
      map((comment) => mapTaskComment(comment)),
    );
  }

  uploadTaskCommentAttachment(
    taskId: number,
    commentId: number,
    file: File,
  ): Observable<TaskCommentAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.api
      .postForm<TaskCommentAttachment>(
        `/projects/tasks/${taskId}/comments/${commentId}/attachments`,
        formData,
      )
      .pipe(
        this.api.unwrap$(),
        map((item) => mapTaskCommentAttachment(item)),
      );
  }

  uploadTaskCommentAttachmentsBatch(
    taskId: number,
    commentId: number,
    files: File[],
  ): Observable<TaskCommentAttachment[]> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    return this.api
      .postForm<TaskCommentAttachment[]>(
        `/projects/tasks/${taskId}/comments/${commentId}/attachments/batch`,
        formData,
      )
      .pipe(
        this.api.unwrap$(),
        map((list) => (list ?? []).map((item) => mapTaskCommentAttachment(item))),
      );
  }

  uploadTaskCommentAttachments(
    taskId: number,
    commentId: number,
    files: File[],
  ): Observable<TaskCommentAttachment[]> {
    if (!files.length) {
      return of([]);
    }
    if (files.length === 1) {
      return this.uploadTaskCommentAttachment(taskId, commentId, files[0]).pipe(map((item) => [item]));
    }
    return this.uploadTaskCommentAttachmentsBatch(taskId, commentId, files).pipe(
      catchError(() =>
        forkJoin(files.map((file) => this.uploadTaskCommentAttachment(taskId, commentId, file))),
      ),
    );
  }

  updateTaskComment(
    taskId: number,
    commentId: number,
    dto: UpdateTaskComment,
  ): Observable<TaskComment> {
    return this.api
      .put<TaskComment>(`/projects/tasks/${taskId}/comments/${commentId}`, dto)
      .pipe(this.api.unwrap$(), map((comment) => mapTaskComment(comment)));
  }

  deleteTaskComment(taskId: number, commentId: number): Observable<boolean> {
    return this.api
      .delete<boolean>(`/projects/tasks/${taskId}/comments/${commentId}`)
      .pipe(this.api.unwrap$());
  }

  deleteTaskCommentAttachment(
    taskId: number,
    commentId: number,
    attachmentId: number,
  ): Observable<boolean> {
    return this.api
      .delete<boolean>(
        `/projects/tasks/${taskId}/comments/${commentId}/attachments/${attachmentId}`,
      )
      .pipe(this.api.unwrap$());
  }

  getTaskAttachments(taskId: number): Observable<TaskAttachment[]> {
    return this.api.get<TaskAttachment[]>(`/projects/tasks/${taskId}/attachments`).pipe(
      this.api.unwrap$(),
      map((list) => (list ?? []).map((item) => mapTaskAttachment(item))),
    );
  }

  uploadTaskAttachment(taskId: number, file: File): Observable<TaskAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.api.postForm<TaskAttachment>(`/projects/tasks/${taskId}/attachments`, formData).pipe(
      this.api.unwrap$(),
      map((item) => mapTaskAttachment(item)),
    );
  }

  deleteTaskAttachment(taskId: number, attachmentId: number): Observable<boolean> {
    return this.api
      .delete<boolean>(`/projects/tasks/${taskId}/attachments/${attachmentId}`)
      .pipe(this.api.unwrap$());
  }

  getColumns(projectId: number): Observable<BoardColumnSummary[]> {
    return this.api.get<BoardColumnSummary[]>(`/projects/${projectId}/columns`).pipe(this.api.unwrap$());
  }

  createColumn(projectId: number, dto: CreateBoardColumn): Observable<BoardColumnSummary> {
    return this.api.post<BoardColumnSummary>(`/projects/${projectId}/columns`, dto).pipe(this.api.unwrap$());
  }

  updateColumn(columnId: number, dto: CreateBoardColumn): Observable<BoardColumnSummary> {
    return this.api.put<BoardColumnSummary>(`/projects/columns/${columnId}`, dto).pipe(this.api.unwrap$());
  }

  deleteColumn(columnId: number): Observable<boolean> {
    return this.api.delete<boolean>(`/projects/columns/${columnId}`).pipe(this.api.unwrap$());
  }
}
