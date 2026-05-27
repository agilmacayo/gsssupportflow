import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { BoardColumn, ProjectDetail, TaskItem } from '../../../core/models/project.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';
import { formatDateEs } from '../../../shared/utils/display-labels';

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

  ngOnInit(): void {
    const id = +this.route.snapshot.paramMap.get('id')!;
    this.load(id);
  }

  columnTone(name: string): string {
    const n = name.toLowerCase();
    if (n.includes('iniciar') || n.includes('pendiente')) return 'tone-start';
    if (n.includes('progreso')) return 'tone-progress';
    if (n.includes('revis')) return 'tone-review';
    if (n.includes('complet')) return 'tone-done';
    return 'tone-default';
  }

  taskPriorityClass(task: TaskItem): string {
    if (!task.ticketPriorityId) return 'badge-medium';
    if (task.ticketPriorityId <= 1) return 'badge-high';
    if (task.ticketPriorityId >= 3) return 'badge-low';
    return 'badge-medium';
  }

  taskPriorityLabel(task: TaskItem): string {
    if (!task.ticketPriorityId) return 'Media';
    if (task.ticketPriorityId <= 1) return 'Alta';
    if (task.ticketPriorityId >= 3) return 'Baja';
    return 'Media';
  }

  formatDue(date?: string): string {
    return date ? formatDateEs(date) : '';
  }

  private load(id: number): void {
    this.loading.set(true);
    this.projectService.getById(id).subscribe({
      next: (p) => {
        this.project.set(p);
        this.columns.set(p.columns);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  drop(event: CdkDragDrop<TaskItem[]>): void {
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

  private persistMove(task: TaskItem, boardColumnId: number, sortOrder: number): void {
    this.projectService.moveTask(task.id, { boardColumnId, sortOrder }).subscribe({
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo mover la tarea'),
    });
  }
}
