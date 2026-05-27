import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { CreateTaskItem } from '../../../core/models/project.models';
import { User } from '../../../core/models/user.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';
import { UserService } from '../../../core/services/user.service';

export interface ProjectTaskFormData {
  projectId: number;
  boardColumnId: number;
  columnName: string;
}

@Component({
  selector: 'app-project-task-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule],
  templateUrl: './project-task-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .dialog-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        padding: 1.25rem 1.5rem;
        border-bottom: 1px solid #e2e8f0;
        background: #fff;
      }
      .header-text h2 {
        margin: 0 0 0.35rem;
        font-size: 1.25rem;
        font-weight: 700;
        color: #0a2d6e;
      }
      .header-text p {
        margin: 0;
        font-size: 0.875rem;
        color: #64748b;
      }
      .close-btn {
        border: none;
        background: #f1f5f9;
        color: #64748b;
        border-radius: 10px;
        padding: 0.4rem;
        cursor: pointer;
      }
      .form-field {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin-bottom: 1rem;
      }
      .form-field label {
        font-size: 0.875rem;
        font-weight: 600;
        color: #1e293b;
      }
      .form-field input,
      .form-field textarea,
      .form-field select {
        padding: 0.75rem 1rem;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 0.9375rem;
        font-family: inherit;
      }
      .form-footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        padding-top: 1rem;
        border-top: 1px solid #e2e8f0;
      }
      .btn-cancel {
        background: #fff;
        border: 1px solid #cbd5e1;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        cursor: pointer;
      }
      .btn-save {
        background: #0061d5;
        border: none;
        color: #fff;
        padding: 0.5rem 1.25rem;
        border-radius: 6px;
        cursor: pointer;
      }
      .btn-save:disabled {
        opacity: 0.7;
      }
    `,
  ],
})
export class ProjectTaskFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly projectService = inject(ProjectService);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly dialogRef = inject(MatDialogRef<ProjectTaskFormComponent>);
  readonly data = inject<ProjectTaskFormData>(MAT_DIALOG_DATA);

  readonly users = signal<User[]>([]);
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    description: [''],
    responsibleUserId: [0],
    dueDate: [''],
    ticketPriorityId: [2],
  });

  ngOnInit(): void {
    this.userService.getAll().subscribe({
      next: (list) => this.users.set(list),
      error: () => this.users.set([]),
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const dto: CreateTaskItem = {
      boardColumnId: this.data.boardColumnId,
      title: raw.title.trim(),
      description: raw.description.trim() || undefined,
      responsibleUserId: raw.responsibleUserId > 0 ? raw.responsibleUserId : undefined,
      ticketPriorityId: raw.ticketPriorityId > 0 ? raw.ticketPriorityId : undefined,
      dueDate: raw.dueDate || undefined,
    };
    this.saving.set(true);
    this.projectService.createTask(this.data.projectId, dto).subscribe({
      next: (task) => {
        this.saving.set(false);
        this.dialogRef.close(task);
      },
      error: (err: Error) => {
        this.saving.set(false);
        void this.confirmDialog.error(err.message || 'No se pudo crear la tarea');
      },
    });
  }
}
