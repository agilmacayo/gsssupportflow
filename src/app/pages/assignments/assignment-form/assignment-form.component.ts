import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DateInputComponent } from '../../../shared/components/date-input/date-input.component';
import {
  FilterableSelectComponent,
  FilterableSelectOption,
} from '../../../shared/components/filterable-select/filterable-select.component';
import { AssignmentType } from '../../../core/models/enums';
import { Equipment } from '../../../core/models/equipment.models';
import { DepartmentOption, User } from '../../../core/models/user.models';
import { assignmentTypeKeyLabelEs } from '../../../shared/utils/display-labels';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';
import { UserService } from '../../../core/services/user.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';

export interface AssignmentFormData {
  equipmentId?: number;
}

@Component({
  selector: 'app-assignment-form',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, MatDialogModule, DateInputComponent, FilterableSelectComponent],
  templateUrl: './assignment-form.component.html',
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
      .form-scroll {
        overflow-y: auto;
        padding: 1.25rem 1.5rem 1.5rem;
        max-height: calc(90vh - 85px);
        background: #fff;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
        align-items: start;
      }
      .form-field {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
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
      .form-field select,
      .form-field input:not(.date-input-field) {
        width: 100%;
        min-height: 2.75rem;
        padding: 0.75rem 1rem;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 0.9375rem;
        line-height: 1.25;
        font-family: inherit;
        background: #fff;
        box-sizing: border-box;
      }
      .form-field select {
        padding-right: 2rem;
        appearance: none;
        background-image:
          linear-gradient(45deg, transparent 50%, #0f172a 50%),
          linear-gradient(135deg, #0f172a 50%, transparent 50%);
        background-position:
          calc(100% - 14px) calc(50% - 2px),
          calc(100% - 9px) calc(50% - 2px);
        background-size: 5px 5px, 5px 5px;
        background-repeat: no-repeat;
      }
      .form-field select:focus,
      .form-field input:not(.date-input-field):focus {
        outline: none;
        border-color: #0061d5;
        box-shadow: 0 0 0 3px rgba(0, 97, 213, 0.1);
      }
      .form-footer {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        padding-top: 0.5rem;
        margin-top: 0.25rem;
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
      .btn-cancel:hover:not(:disabled) {
        background: #f8fafc;
      }
      .btn-cancel:disabled {
        opacity: 0.65;
        cursor: not-allowed;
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
      .btn-save:hover:not(:disabled) {
        background: #0052b4;
      }
      .btn-save:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }
      @media (max-width: 640px) {
        .form-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AssignmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly equipmentService = inject(EquipmentService);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialogRef = inject(MatDialogRef<AssignmentFormComponent>);
  private readonly dialogData = inject<AssignmentFormData | null>(MAT_DIALOG_DATA, { optional: true });

  readonly loading = signal(false);
  readonly assignmentType = signal(AssignmentType.User);
  readonly isUserType = computed(() => this.assignmentType() === AssignmentType.User);
  readonly userOptions = computed((): FilterableSelectOption[] =>
    this.users().map((user) => ({
      id: user.id,
      label: `${user.firstName} ${user.lastName}`.trim() || user.username,
    })),
  );
  readonly departmentOptions = computed((): FilterableSelectOption[] =>
    this.departments().map((department) => ({
      id: department.id,
      label: department.name,
    })),
  );
  readonly equipments = signal<Equipment[]>([]);
  readonly users = signal<User[]>([]);
  readonly departments = signal<DepartmentOption[]>([]);

  readonly typeOptions = [
    { label: assignmentTypeKeyLabelEs('User'), value: AssignmentType.User },
    { label: assignmentTypeKeyLabelEs('Department'), value: AssignmentType.Department },
  ];

  readonly form = this.fb.nonNullable.group({
    equipmentId: [null as number | null, Validators.required],
    assignmentType: [AssignmentType.User, Validators.required],
    userId: [null as number | null],
    departmentId: [null as number | null],
    startDate: [this.todayIso(), Validators.required],
    observation: [''],
  });

  ngOnInit(): void {
    if (this.dialogData?.equipmentId) {
      this.form.patchValue({ equipmentId: this.dialogData.equipmentId });
    }

    this.equipmentService.getAll().subscribe({
      next: (items) => this.equipments.set(items),
      error: () => this.equipments.set([]),
    });
    this.userService.getAll().subscribe({
      next: (items) => this.users.set(items),
      error: () => this.users.set([]),
    });
    this.userService.getDepartments().subscribe({
      next: (items) => this.departments.set(items),
      error: () => this.departments.set([]),
    });

    this.form.controls.assignmentType.valueChanges.subscribe((type) => {
      const normalized = this.assignmentTypeValue(type);
      this.assignmentType.set(normalized);
      if (normalized === AssignmentType.User) {
        this.form.patchValue({ departmentId: null }, { emitEvent: false });
      } else {
        this.form.patchValue({ userId: null }, { emitEvent: false });
      }
    });
  }

  submit(): void {
    const values = this.form.getRawValue();
    const assignmentType = this.assignmentTypeValue(values.assignmentType);
    if (assignmentType === AssignmentType.User && !values.userId) {
      this.confirmDialog.error('Seleccione el usuario a asignar.');
      return;
    }
    if (assignmentType === AssignmentType.Department && !values.departmentId) {
      this.confirmDialog.error('Seleccione el departamento a asignar.');
      return;
    }
    if (this.form.invalid || values.equipmentId == null) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.equipmentService
      .createAssignment({
        equipmentId: values.equipmentId,
        assignmentType,
        userId: assignmentType === AssignmentType.User ? values.userId ?? undefined : undefined,
        departmentId:
          assignmentType === AssignmentType.Department ? values.departmentId ?? undefined : undefined,
        startDate: values.startDate,
        observation: values.observation || undefined,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.confirmDialog.success('Asignación creada');
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo crear la asignación'));
        },
      });
  }

  closeForm(): void {
    this.dialogRef.close(false);
  }

  private assignmentTypeValue(value: AssignmentType | string | number): AssignmentType {
    return Number(value) as AssignmentType;
  }

  private todayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
