import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DateInputComponent } from '../../../shared/components/date-input/date-input.component';
import { EquipmentStatus } from '../../../core/models/enums';
import { equipmentStatusOptions } from '../../../shared/utils/display-labels';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';

@Component({
  selector: 'app-equipment-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, DateInputComponent],
  templateUrl: './equipment-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .form-shell {
      max-width: 100%;
      margin: 0 auto;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 24px 64px rgba(15, 23, 42, 0.25);
      overflow: hidden;
    }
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
    .form-body {
      padding: 1.25rem 1.5rem 1.5rem;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }
    .form-field.full-width {
      grid-column: 1 / -1;
    }
    .form-field label {
      font-size: 0.875rem;
      font-weight: 600;
      color: #1e293b;
    }
    .form-field .req {
      color: #dc2626;
    }
    .form-field input:not(.date-input-field),
    .form-field select {
      padding: 0.75rem 1rem;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.9375rem;
      font-family: inherit;
      background: #fff;
    }
    .form-field input:not(.date-input-field):focus,
    .form-field select:focus {
      outline: none;
      border-color: #0061d5;
      box-shadow: 0 0 0 3px rgba(0, 97, 213, 0.1);
    }
    .form-alert {
      background: #fee2e2;
      border: 1px solid #fecaca;
      color: #991b1b;
      border-radius: 8px;
      padding: 0.75rem 1rem;
      margin: 0 0 1rem;
      font-size: 0.86rem;
    }
    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 0.75rem;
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
  `],
})
export class EquipmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly equipmentService = inject(EquipmentService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialogRef = inject(MatDialogRef<EquipmentFormComponent>, { optional: true });
  private readonly dialogData = inject<{ id?: number }>(MAT_DIALOG_DATA, { optional: true });

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly validationAlert = signal('');
  private equipmentId: number | null = null;

  readonly statusOptions = equipmentStatusOptions();

  readonly form = this.fb.nonNullable.group({
    internalCode: ['', Validators.required],
    serial: ['', Validators.required],
    barcode: [''],
    templateId: [0, Validators.required],
    brandId: [0, Validators.required],
    modelId: [0, Validators.required],
    colorId: [0, Validators.required],
    status: [EquipmentStatus.Available, Validators.required],
    locationId: [0, Validators.required],
    purchaseDate: [''],
  });

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const id = this.dialogData?.id ? String(this.dialogData.id) : routeId;
    if (id) {
      this.isEdit.set(true);
      this.equipmentId = +id;
      this.equipmentService.getById(this.equipmentId).subscribe((e) => this.form.patchValue(e));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.validationAlert.set('Complete los campos obligatorios.');
      return;
    }
    this.validationAlert.set('');
    this.loading.set(true);
    const dto = this.form.getRawValue();
    const req =
      this.isEdit() && this.equipmentId
        ? this.equipmentService.update(this.equipmentId, dto)
        : this.equipmentService.create(dto);
    req.subscribe({
      next: (e) => {
        this.loading.set(false);
        this.validationAlert.set('');
        this.confirmDialog.success('Equipo guardado');
        if (this.dialogRef) {
          this.dialogRef.close(true);
        } else {
          void this.router.navigate(['/app/equipment', e.id]);
        }
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'No se pudo guardar el equipo');
      },
    });
  }

  closeForm(): void {
    if (this.dialogRef) {
      this.dialogRef.close(false);
    } else {
      void this.router.navigate(['/app/equipment']);
    }
  }
}
