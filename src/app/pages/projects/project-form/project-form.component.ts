import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CreateProject, UpdateProject } from '../../../core/models/project.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ProjectService } from '../../../core/services/project.service';

function requiredNonBlank(control: AbstractControl): ValidationErrors | null {
  const value = typeof control.value === 'string' ? control.value.trim() : '';
  return value.length > 0 ? null : { required: true };
}

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule],
  templateUrl: './project-form.component.html',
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
        text-align: left;
      }
      .header-text p {
        margin: 0;
        font-size: 0.875rem;
        color: #64748b;
        line-height: 1.45;
      }
      .close-btn {
        border: none;
        background: #f1f5f9;
        color: #64748b;
        border-radius: 10px;
        padding: 0.4rem;
        cursor: pointer;
        display: flex;
        flex-shrink: 0;
      }
      .close-btn:hover {
        background: #e2e8f0;
        color: #1e293b;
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
      .form-field .req {
        color: #dc2626;
      }
      .form-field input,
      .form-field textarea {
        padding: 0.75rem 1rem;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 0.9375rem;
        font-family: inherit;
      }
      .form-field input:focus,
      .form-field textarea:focus {
        outline: none;
        border-color: #0061d5;
        box-shadow: 0 0 0 3px rgba(0, 97, 213, 0.1);
      }
      .form-field input.ng-invalid.ng-touched,
      .form-field textarea.ng-invalid.ng-touched {
        border-color: #dc2626;
      }
      .field-error {
        font-size: 0.8125rem;
        color: #b91c1c;
      }
      .form-footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        margin-top: 0.5rem;
        padding-top: 1.25rem;
        border-top: 1px solid #e2e8f0;
      }
      .btn-cancel {
        background: #fff;
        border: 1px solid #cbd5e1;
        color: #0f172a;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        font-weight: 500;
        font-size: 0.875rem;
        cursor: pointer;
      }
      .btn-save {
        background: #0061d5;
        border: none;
        color: #fff;
        padding: 0.5rem 1.25rem;
        border-radius: 6px;
        font-weight: 500;
        font-size: 0.875rem;
        cursor: pointer;
      }
      .btn-save:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
      .alert-error {
        background: #fee2e2;
        border: 1px solid #fecaca;
        color: #991b1b;
        border-radius: 8px;
        padding: 0.75rem 1rem;
        margin-bottom: 1rem;
        font-size: 0.86rem;
      }
    `,
  ],
})
export class ProjectFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectService = inject(ProjectService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialogRef = inject(MatDialogRef<ProjectFormComponent>, { optional: true });
  private readonly dialogData = inject<{ id?: number }>(MAT_DIALOG_DATA, { optional: true });

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly validationAlert = signal('');
  private projectId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, requiredNonBlank]],
    description: ['', [Validators.required, requiredNonBlank]],
  });

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const id = this.dialogData?.id ? String(this.dialogData.id) : routeId;
    if (id) {
      this.isEdit.set(true);
      this.projectId = +id;
      this.projectService.getById(this.projectId).subscribe((p) =>
        this.form.patchValue({
          name: p.name,
          description: p.description ?? '',
        }),
      );
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.validationAlert.set('Complete los campos obligatorios. No deje campos en blanco.');
      return;
    }

    const name = this.form.controls.name.value.trim();
    const description = this.form.controls.description.value.trim();
    if (!name || !description) {
      this.form.markAllAsTouched();
      this.validationAlert.set('El nombre y la descripción son obligatorios.');
      return;
    }

    const dto: CreateProject | UpdateProject = { name, description };
    this.validationAlert.set('');
    this.loading.set(true);
    const req =
      this.isEdit() && this.projectId
        ? this.projectService.update(this.projectId, dto)
        : this.projectService.create(dto);
    req.subscribe({
      next: (p) => {
        this.loading.set(false);
        this.validationAlert.set('');
        this.confirmDialog.success(this.isEdit() ? 'Proyecto actualizado.' : 'Proyecto creado.');
        if (this.dialogRef) {
          this.dialogRef.close(true);
        } else {
          void this.router.navigate(['/app/projects', p.id]);
        }
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'No se pudo guardar el proyecto.');
      },
    });
  }

  closeForm(): void {
    if (this.dialogRef) {
      this.dialogRef.close(false);
    } else {
      void this.router.navigate(['/app/projects']);
    }
  }
}
