import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SecureApiImageComponent } from '../../../shared/components/secure-api-image/secure-api-image.component';
import { BoardColumn, ProjectDetail, TaskItem } from '../../../core/models/project.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { PermissionService } from '../../../core/services/permission.service';
import { ProjectService } from '../../../core/services/project.service';
import { SessionService } from '../../../core/auth/session.service';
import {
  boardColumnLabelEs,
  boardColumnToneClass,
  formatDateEs,
  isCompletedBoardColumn,
  ticketPriorityBadgeClass,
  ticketPriorityLabelEs,
} from '../../../shared/utils/display-labels';
import { ProjectTaskDetailComponent } from '../project-task-detail/project-task-detail.component';
import { ProjectTaskFormComponent } from '../project-task-form/project-task-form.component';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { mergeTasksIntoColumns } from '../../../shared/utils/project-normalize.util';
import {
  canManageProjectTasks,
  canManageProjectTasksInAnyColumn,
  canMoveProjectTasks,
  canParticipateInProjectTasks,
  canCompleteProjectSubTasks,
} from '../../../shared/utils/project-task-access.util';
import { plainTextPreview } from '../../../shared/validators/form.validators';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [DragDropModule, PageHeaderComponent, RouterLink, MatDialogModule, SecureApiImageComponent],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectService = inject(ProjectService);
  private readonly permissionService = inject(PermissionService);
  private readonly sessionService = inject(SessionService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);

  private projectId = 0;

  readonly project = signal<ProjectDetail | null>(null);
  readonly columns = signal<BoardColumn[]>([]);
  readonly loading = signal(true);
  readonly dragging = signal(false);

  readonly columnLabel = boardColumnLabelEs;

  readonly canManageTasks = () => canManageProjectTasks(this.permissionService, this.sessionService);

  readonly canMoveTasks = () => canMoveProjectTasks(this.permissionService, this.sessionService);

  readonly canParticipateInTasks = () =>
    canParticipateInProjectTasks(this.permissionService, this.sessionService);

  readonly canCompleteSubTasks = () =>
    canCompleteProjectSubTasks(this.permissionService, this.sessionService);

  ngOnInit(): void {
    this.projectId = +this.route.snapshot.paramMap.get('id')!;
    this.load();
  }

  columnTone(name: string): string {
    return boardColumnToneClass(name);
  }

  taskPriorityClass(task: TaskItem): string {
    return ticketPriorityBadgeClass(task.ticketPriorityName);
  }

  taskPriorityLabel(task: TaskItem): string {
    return ticketPriorityLabelEs(task.ticketPriorityName);
  }

  formatDue(date?: string): string {
    return date ? formatDateEs(date) : '';
  }

  isDueOverdue(date?: string): boolean {
    if (!date) return false;
    const due = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  }

  commentCount(task: TaskItem): number {
    return task.commentCount ?? task.comments?.length ?? 0;
  }

  subTaskCount(task: TaskItem): number {
    return task.subTasks?.length ?? 0;
  }

  subTaskDone(task: TaskItem): number {
    return task.subTasks?.filter((s) => s.isCompleted).length ?? 0;
  }

  assigneeInitials(task: TaskItem): string {
    const name = task.responsibleUserName?.trim();
    if (!name) return '?';
    const parts = name.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  totalTasks(): number {
    return this.columns().reduce((sum, col) => sum + col.tasks.length, 0);
  }

  /** Solo la primera columna del flujo (Pendiente) permite crear tareas. */
  canAddTask(col: BoardColumn): boolean {
    return this.isPendingColumn(col);
  }

  /** Editar/eliminar tareas: Pendiente para técnicos; cualquier columna para líder/admin. */
  canModifyTaskInColumn(col: BoardColumn): boolean {
    if (!this.canManageTasks()) {
      return false;
    }
    if (canManageProjectTasksInAnyColumn(this.sessionService)) {
      return true;
    }
    return this.isPendingColumn(col);
  }

  isTaskInPendingColumn(task: TaskItem): boolean {
    const cols = this.columns();
    return cols.length > 0 && task.boardColumnId === cols[0].id;
  }

  private isPendingColumn(col: BoardColumn): boolean {
    const cols = this.columns();
    return cols.length > 0 && cols[0].id === col.id;
  }

  canEnterColumn(targetCol: BoardColumn): (drag: CdkDrag<TaskItem>, drop: CdkDropList<TaskItem[]>) => boolean {
    return (drag, drop) => {
      const sourceId = drag.dropContainer.id;
      const targetId = drop.id;
      if (this.isTechnicianMoveRestricted()) {
        if (isCompletedBoardColumn(targetCol.name)) {
          return false;
        }
        if (sourceId === targetId) {
          const sourceCol = this.columns().find((c) => `col-${c.id}` === sourceId);
          if (sourceCol && isCompletedBoardColumn(sourceCol.name)) {
            return false;
          }
        }
      }
      if (sourceId === targetId) {
        return true;
      }
      return this.isAdjacentColumnDrop(sourceId, targetId);
    };
  }

  private isTechnicianMoveRestricted(): boolean {
    return this.sessionService.isTechnician() && !this.sessionService.isMasterAdmin();
  }

  reload(): void {
    this.load();
  }

  openAddTask(col: BoardColumn): void {
    if (!this.canAddTask(col) || !this.canManageTasks()) {
      return;
    }
    const dialogRef = this.dialog.open(ProjectTaskFormComponent, {
      width: '860px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: {
        projectId: this.projectId,
        boardColumnId: col.id,
        columnName: boardColumnLabelEs(col.name),
        participants: this.project()?.participants,
      },
    });
    dialogRef.afterClosed().subscribe((task) => {
      if (task) this.reload();
    });
  }

  onEditTask(event: Event, task: TaskItem, col: BoardColumn): void {
    event.stopPropagation();
    event.preventDefault();
    if (!this.canModifyTaskInColumn(col)) {
      return;
    }
    const dialogRef = this.dialog.open(ProjectTaskFormComponent, {
      width: '860px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: {
        projectId: this.projectId,
        boardColumnId: task.boardColumnId,
        columnName: boardColumnLabelEs(col.name),
        taskId: task.id,
        participants: this.project()?.participants,
      },
    });
    dialogRef.afterClosed().subscribe((updated) => {
      if (updated) {
        this.reload();
      }
    });
  }

  taskDescriptionPreview(description?: string): string | null {
    const preview = plainTextPreview(description, 120);
    return preview || null;
  }

  onTaskCardClick(task: TaskItem, columnName: string): void {
    if (this.dragging()) return;
    this.openTaskDetail(task, columnName);
  }

  async onDeleteTask(event: Event, task: TaskItem, col: BoardColumn): Promise<void> {
    event.stopPropagation();
    event.preventDefault();
    if (!this.canModifyTaskInColumn(col)) {
      return;
    }
    const ok = await this.confirmDialog.confirm(
      'Eliminar tarea',
      `¿Confirma que desea eliminar la tarea "${task.title}"?`,
    );
    if (!ok) {
      return;
    }
    this.projectService.deleteTask(task.id).subscribe({
      next: () => {
        void this.confirmDialog.success('Tarea eliminada');
        this.reload();
      },
      error: (err: Error) =>
        void this.confirmDialog.error(err.message || 'No se pudo eliminar la tarea'),
    });
  }

  openTaskDetail(task: TaskItem, columnName: string): void {
    const ref = this.dialog.open(ProjectTaskDetailComponent, {
      width: '960px',
      maxWidth: '96vw',
      maxHeight: '92vh',
      panelClass: 'custom-dialog-container',
      data: {
        taskId: task.id,
        projectId: this.projectId,
        boardColumnId: task.boardColumnId,
        columnName: boardColumnLabelEs(columnName),
        canManageTask: this.canManageTasks() && this.isTaskInPendingColumn(task),
        canCompleteSubTasks: this.canCompleteSubTasks(),
        canComment: this.canParticipateInTasks(),
        onTaskUpdated: (updated: TaskItem) => this.patchTaskOnBoard(updated),
      },
    });
    ref.afterClosed().subscribe((changed) => {
      if (changed) {
        this.reload();
      }
    });
  }

  drop(event: CdkDragDrop<TaskItem[]>): void {
    if (!this.canMoveTasks()) {
      return;
    }
    if (
      event.previousContainer !== event.container &&
      this.isTechnicianMoveRestricted()
    ) {
      const targetCol = this.columns().find((c) => `col-${c.id}` === event.container.id);
      if (targetCol && isCompletedBoardColumn(targetCol.name)) {
        void this.confirmDialog.error(
          'Como técnico, solo puede mover la tarea hasta la columna Revisión.',
        );
        return;
      }
    }
    if (
      event.previousContainer !== event.container &&
      !this.isAdjacentColumnDrop(event.previousContainer.id, event.container.id)
    ) {
      void this.confirmDialog.error(
        'Solo puede mover la tarea a la columna inmediatamente anterior o siguiente del flujo.',
      );
      return;
    }

    const cols = [...this.columns()];
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
      const col = cols.find((c) => `col-${c.id}` === event.container.id);
      if (col) {
        col.tasks = [...event.container.data];
        col.tasks.forEach((t, i) => (t.sortOrder = i + 1));
        const task = col.tasks[event.currentIndex];
        if (task) this.persistMove(task, col.id, event.currentIndex);
      }
    } else {
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
      const targetCol = cols.find((c) => `col-${c.id}` === event.container.id);
      const sourceCol = cols.find((c) => `col-${c.id}` === event.previousContainer.id);
      if (targetCol && sourceCol) {
        targetCol.tasks = [...event.container.data];
        sourceCol.tasks = [...event.previousContainer.data];
        const task = targetCol.tasks[event.currentIndex];
        if (task) this.persistMove(task, targetCol.id, event.currentIndex);
      }
    }
    this.columns.set(cols);
  }

  private patchTaskOnBoard(updated: TaskItem): void {
    const cols = this.columns().map((col) => ({
      ...col,
      tasks: col.tasks.map((t) =>
        t.id === updated.id
          ? {
              ...t,
              subTasks: updated.subTasks.map((s) => ({ ...s })),
              commentCount: updated.commentCount ?? t.commentCount,
              ticketPriorityId: updated.ticketPriorityId ?? t.ticketPriorityId,
              ticketPriorityName: updated.ticketPriorityName ?? t.ticketPriorityName,
            }
          : t,
      ),
    }));
    this.columns.set(cols);
  }

  private load(): void {
    this.loading.set(true);
    forkJoin({
      project: this.projectService.getById(this.projectId),
      tasks: this.projectService.getTasksByProject(this.projectId),
    }).subscribe({
      next: ({ project, tasks }) => {
        this.project.set(project);
        this.columns.set(mergeTasksIntoColumns(project.columns, tasks));
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.project.set(null);
        this.columns.set([]);
        void this.confirmDialog.error(
          getApiErrorMessage(err, 'No se pudo cargar el proyecto. Verifique permisos y conexión con el servidor.'),
        );
      },
    });
  }

  /** Índice de posición en columna (0-based); la API espera sortOrder desde 1. */
  private persistMove(task: TaskItem, boardColumnId: number, positionIndex: number): void {
    this.projectService
      .moveTask(task.id, { boardColumnId, sortOrder: positionIndex + 1 })
      .subscribe({
        error: (err: unknown) => {
          void this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo mover la tarea'));
          this.reload();
        },
      });
  }

  private isAdjacentColumnDrop(sourceListId: string, targetListId: string): boolean {
    const sourceCol = this.columnByListId(sourceListId);
    const targetCol = this.columnByListId(targetListId);
    if (!sourceCol || !targetCol) {
      return false;
    }
    if (sourceCol.id === targetCol.id) {
      return true;
    }
    return Math.abs(targetCol.sortOrder - sourceCol.sortOrder) <= 1;
  }

  private columnByListId(listId: string): BoardColumn | undefined {
    const match = listId.match(/^col-(\d+)$/);
    if (!match) {
      return undefined;
    }
    const columnId = Number(match[1]);
    return this.columns().find((c) => c.id === columnId);
  }
}
