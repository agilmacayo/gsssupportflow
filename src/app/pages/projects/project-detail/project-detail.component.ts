import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { BoardColumn, ProjectDetail, TaskItem } from '../../../core/models/project.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';
import {
  boardColumnLabelEs,
  formatDateEs,
  ticketPriorityLabelEs,
} from '../../../shared/utils/display-labels';
import { ProjectTaskDetailComponent } from '../project-task-detail/project-task-detail.component';
import { ProjectTaskFormComponent } from '../project-task-form/project-task-form.component';

@Component({
  selector: 'app-project-detail',
  standalone: true,
  imports: [DragDropModule, PageHeaderComponent, RouterLink, MatDialogModule],
  templateUrl: './project-detail.component.html',
  styleUrl: './project-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectService = inject(ProjectService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);

  private projectId = 0;

  readonly project = signal<ProjectDetail | null>(null);
  readonly columns = signal<BoardColumn[]>([]);
  readonly loading = signal(true);
  readonly dragging = signal(false);

  readonly columnLabel = boardColumnLabelEs;

  ngOnInit(): void {
    this.projectId = +this.route.snapshot.paramMap.get('id')!;
    this.load();
  }

  columnTone(name: string): string {
    const n = name.toLowerCase();
    if (n.includes('pending') || n.includes('pendiente') || n.includes('iniciar') || n.includes('backlog')) {
      return 'tone-pending';
    }
    if (n.includes('develop') || n.includes('desarrollo') || n.includes('progreso')) return 'tone-progress';
    if (n.includes('desarrollad') || n.includes('hecho')) return 'tone-developed';
    if (n.includes('review') || n.includes('revis')) return 'tone-review';
    if (n.includes('complet') || n.includes('done') || n.includes('finish') || n.includes('final') || n.includes('cerrad')) {
      return 'tone-done';
    }
    return 'tone-default';
  }

  taskPriorityClass(task: TaskItem): string {
    if (!task.ticketPriorityId) return 'badge-medium';
    if (task.ticketPriorityId <= 1) return 'badge-high';
    if (task.ticketPriorityId >= 3) return 'badge-low';
    return 'badge-medium';
  }

  taskPriorityLabel(task: TaskItem): string {
    if (task.ticketPriorityName) return ticketPriorityLabelEs(task.ticketPriorityName);
    if (!task.ticketPriorityId) return 'Media';
    if (task.ticketPriorityId <= 1) return 'Alta';
    if (task.ticketPriorityId >= 3) return 'Baja';
    return 'Media';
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
    const cols = this.columns();
    return cols.length > 0 && cols[0].id === col.id;
  }

  canEnterColumn(targetCol: BoardColumn): (drag: CdkDrag<TaskItem>, drop: CdkDropList<TaskItem[]>) => boolean {
    return (drag, drop) => {
      const sourceId = drag.dropContainer.id;
      const targetId = drop.id;
      if (sourceId === targetId) {
        return true;
      }
      return this.isAdjacentColumnDrop(sourceId, targetId);
    };
  }

  reload(): void {
    this.load();
  }

  openAddTask(col: BoardColumn): void {
    if (!this.canAddTask(col)) {
      return;
    }
    const dialogRef = this.dialog.open(ProjectTaskFormComponent, {
      width: '520px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: {
        projectId: this.projectId,
        boardColumnId: col.id,
        columnName: boardColumnLabelEs(col.name),
      },
    });
    dialogRef.afterClosed().subscribe((task) => {
      if (task) this.reload();
    });
  }

  onTaskCardClick(task: TaskItem, columnName: string): void {
    if (this.dragging()) return;
    this.openTaskDetail(task, columnName);
  }

  openTaskDetail(task: TaskItem, columnName: string): void {
    this.dialog.open(ProjectTaskDetailComponent, {
      width: '640px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      data: { task, columnName: boardColumnLabelEs(columnName) },
    });
  }

  drop(event: CdkDragDrop<TaskItem[]>): void {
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
        col.tasks.forEach((t, i) => (t.sortOrder = i));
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

  private load(): void {
    this.loading.set(true);
    this.projectService.getById(this.projectId).subscribe({
      next: (p) => {
        this.project.set(p);
        this.columns.set([...p.columns].sort((a, b) => a.sortOrder - b.sortOrder));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private persistMove(task: TaskItem, boardColumnId: number, sortOrder: number): void {
    this.projectService.moveTask(task.id, { boardColumnId, sortOrder }).subscribe({
      error: (err: Error) => void this.confirmDialog.error(err.message || 'No se pudo mover la tarea'),
    });
  }

  private isAdjacentColumnDrop(sourceListId: string, targetListId: string): boolean {
    const sourceIndex = this.columnIndexByListId(sourceListId);
    const targetIndex = this.columnIndexByListId(targetListId);
    if (sourceIndex < 0 || targetIndex < 0) {
      return false;
    }
    return Math.abs(sourceIndex - targetIndex) === 1;
  }

  private columnIndexByListId(listId: string): number {
    const match = listId.match(/^col-(\d+)$/);
    if (!match) {
      return -1;
    }
    const columnId = Number(match[1]);
    return this.columns().findIndex((c) => c.id === columnId);
  }
}
