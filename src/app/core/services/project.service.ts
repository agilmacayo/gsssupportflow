import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BoardColumnSummary,
  CreateBoardColumn,
  CreateProject,
  CreateTaskItem,
  MoveTaskItem,
  Project,
  ProjectDetail,
  SubTask,
  TaskComment,
  TaskItem,
  UpdateProject,
  UpdateTaskItem,
} from '../models/project.models';
import { ApiClientService } from './api-client.service';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly api = inject(ApiClientService);

  getAll(): Observable<Project[]> {
    return this.api.get<Project[]>('/projects').pipe(this.api.unwrap$());
  }

  getById(id: number): Observable<ProjectDetail> {
    return this.api.get<ProjectDetail>(`/projects/${id}`).pipe(this.api.unwrap$());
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
    return this.api.post<TaskItem>(`/projects/${projectId}/tasks`, dto).pipe(this.api.unwrap$());
  }

  updateTask(taskId: number, dto: UpdateTaskItem): Observable<TaskItem> {
    return this.api.put<TaskItem>(`/projects/tasks/${taskId}`, dto).pipe(this.api.unwrap$());
  }

  moveTask(taskId: number, dto: MoveTaskItem): Observable<TaskItem> {
    return this.api.patch<TaskItem>(`/projects/tasks/${taskId}/move`, dto).pipe(this.api.unwrap$());
  }

  deleteTask(taskId: number): Observable<boolean> {
    return this.api.delete<boolean>(`/projects/tasks/${taskId}`).pipe(this.api.unwrap$());
  }

  createSubTask(taskId: number, title: string): Observable<SubTask> {
    return this.api.post<SubTask>(`/projects/tasks/${taskId}/subtasks`, { title }).pipe(this.api.unwrap$());
  }

  updateSubTask(subTaskId: number, title: string, isCompleted: boolean): Observable<SubTask> {
    return this.api.put<SubTask>(`/projects/subtasks/${subTaskId}`, { title, isCompleted }).pipe(this.api.unwrap$());
  }

  deleteSubTask(subTaskId: number): Observable<boolean> {
    return this.api.delete<boolean>(`/projects/subtasks/${subTaskId}`).pipe(this.api.unwrap$());
  }

  addTaskComment(taskId: number, content: string): Observable<TaskComment> {
    return this.api.post<TaskComment>(`/projects/tasks/${taskId}/comments`, { content }).pipe(this.api.unwrap$());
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
