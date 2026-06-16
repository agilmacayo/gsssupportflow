import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DepartmentOption } from '../../../core/models/user.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-department-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule],
  templateUrl: './department-form.component.html',
  styleUrl: './department-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly dialogRef = inject(MatDialogRef<DepartmentFormComponent>);
  readonly data = inject<DepartmentOption | null>(MAT_DIALOG_DATA);
  readonly saving = signal(false);

  readonly isEdit = !!this.data?.id;

  readonly form = this.fb.nonNullable.group({
    name: [this.data?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    description: [this.data?.description ?? ''],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const raw = this.form.getRawValue();
    const dto = { name: raw.name.trim(), description: raw.description.trim() || undefined };
    const request$ = this.isEdit
      ? this.userService.updateDepartment(this.data!.id, dto)
      : this.userService.createDepartment(dto);
    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.confirmDialog.success(this.isEdit ? 'Departamento actualizado' : 'Departamento creado');
        this.dialogRef.close(true);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.confirmDialog.error(this.toErrorMessage(err, 'No se pudo guardar el departamento.'));
      },
    });
  }

  private toErrorMessage(err: unknown, fallback: string): string {
    const error = err as {
      message?: string;
      error?: { message?: string; title?: string; errors?: Record<string, string[]> };
    };
    if (error?.error?.errors) {
      return Object.values(error.error.errors).flat().join('\n');
    }
    return error?.error?.message ?? error?.error?.title ?? error?.message ?? fallback;
  }
}
