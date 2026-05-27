import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { TaskItem } from '../../../core/models/project.models';
import { formatDateEs, formatDateTimeEs } from '../../../shared/utils/display-labels';

export interface ProjectTaskDetailData {
  task: TaskItem;
  columnName: string;
}

@Component({
  selector: 'app-project-task-detail',
  standalone: true,
  imports: [MatDialogModule],
  templateUrl: './project-task-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .dialog-header {
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid #e2e8f0;
      }
      .dialog-header h2 {
        margin: 0 0 0.35rem;
        font-size: 1.125rem;
        color: #0a2d6e;
      }
      .dialog-header p {
        margin: 0;
        font-size: 0.8125rem;
        color: #64748b;
      }
      .dialog-body {
        padding: 1.25rem 1.5rem 1.5rem;
        max-height: 70vh;
        overflow-y: auto;
      }
      .meta-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      .meta-item {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 0.65rem 0.75rem;
        font-size: 0.8125rem;
      }
      .meta-item strong {
        display: block;
        color: #64748b;
        font-size: 0.7rem;
        margin-bottom: 0.2rem;
      }
      .section-title {
        margin: 1rem 0 0.5rem;
        font-size: 0.875rem;
        font-weight: 700;
        color: #0f172a;
      }
      .desc-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 0.75rem 1rem;
        font-size: 0.875rem;
        line-height: 1.5;
        color: #334155;
      }
      .list-plain {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .list-plain li {
        padding: 0.5rem 0;
        border-bottom: 1px solid #f1f5f9;
        font-size: 0.8125rem;
      }
      .comment-item {
        padding: 0.65rem 0;
        border-bottom: 1px solid #f1f5f9;
      }
      .comment-meta {
        font-size: 0.75rem;
        color: #64748b;
        margin-bottom: 0.25rem;
      }
      .preview-img {
        width: 100%;
        max-height: 200px;
        object-fit: cover;
        border-radius: 8px;
        border: 1px solid #e2e8f0;
        margin-bottom: 1rem;
      }
      .btn-close {
        margin: 0 1.5rem 1.25rem;
        display: block;
        margin-left: auto;
        background: #0061d5;
        color: #fff;
        border: none;
        padding: 0.5rem 1.25rem;
        border-radius: 6px;
        cursor: pointer;
      }
    `,
  ],
})
export class ProjectTaskDetailComponent {
  readonly data = inject<ProjectTaskDetailData>(MAT_DIALOG_DATA);

  formatDate(date?: string): string {
    return date ? formatDateEs(date) : '—';
  }

  formatDateTime(value: string): string {
    return formatDateTimeEs(value);
  }

  subTaskProgress(): string {
    const total = this.data.task.subTasks?.length ?? 0;
    if (!total) return '0/0';
    const done = this.data.task.subTasks.filter((s) => s.isCompleted).length;
    return `${done}/${total}`;
  }

  commentCount(): number {
    return this.data.task.commentCount ?? this.data.task.comments?.length ?? 0;
  }
}
