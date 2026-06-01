import { CdkDrag, CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { BoardColumn, ProjectDetail, TaskItem } from '../../../core/models/project.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';
import { boardColumnLabelEs, boardColumnToneClass, formatDateEs, ticketPriorityBadgeClass, ticketPriorityLabelEs } from '../../../shared/utils/display-labels';
import { mergeTasksIntoColumns } from '../../../shared/utils/project-normalize.util';

@Component({
  selector: 'app-project-kanban',
  standalone: true,
  imports: [DragDropModule, PageHeaderComponent, RouterLink],
  templateUrl: './project-kanban.component.html',
  styleUrl: './project-kanban.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectKanbanComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectService = inject(ProjectService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly project = signal<ProjectDetail | null>(null);
  readonly columns = signal<BoardColumn[]>([]);
  readonly loading = signal(true);

  readonly columnLabel = boardColumnLabelEs;

  ngOnInit(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.load(id);
  }

  columnTone(name: string): string {
    return boardColumnToneClass(name);
  }

  canEnterColumn(targetCol: BoardColumn): (drag: CdkDrag<TaskItem>, drop: { id: string }) => boolean {
    return (drag, drop) => {
      const sourceId = drag.dropContainer.id;
      const targetId = drop.id;
      if (sourceId === targetId) {
        return true;
      }
      return this.isAdjacentColumnDrop(sourceId, targetId);
    };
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

  private load(id: number): void {
    this.loading.set(true);
    forkJoin({
      project: this.projectService.getById(id),
      tasks: this.projectService.getTasksByProject(id),
    }).subscribe({
      next: ({ project, tasks }) => {
        this.project.set(project);
        this.columns.set(mergeTasksIntoColumns(project.columns, tasks));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  drop(event: CdkDragDrop<TaskItem[]>): void {
    const cols = [...this.columns()];
    if (
      event.previousContainer !== event.container &&
      !this.isAdjacentColumnDrop(event.previousContainer.id, event.container.id)
    ) {
      return;
    }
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
      transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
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

  private persistMove(task: TaskItem, boardColumnId: number, positionIndex: number): void {
    this.projectService
      .moveTask(task.id, { boardColumnId, sortOrder: positionIndex + 1 })
      .subscribe({
        error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo mover la tarea'),
      });
  }

  private isAdjacentColumnDrop(sourceListId: string, targetListId: string): boolean {
    const cols = this.columns();
    const sourceCol = cols.find((c) => `col-${c.id}` === sourceListId);
    const targetCol = cols.find((c) => `col-${c.id}` === targetListId);
    if (!sourceCol || !targetCol) {
      return false;
    }
    return Math.abs(targetCol.sortOrder - sourceCol.sortOrder) <= 1;
  }
}
