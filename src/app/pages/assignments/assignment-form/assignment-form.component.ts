import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DateInputComponent } from '../../../shared/components/date-input/date-input.component';
import { AssignmentType } from '../../../core/models/enums';
import { Equipment } from '../../../core/models/equipment.models';
import { DepartmentOption, User } from '../../../core/models/user.models';
import { assignmentTypeKeyLabelEs } from '../../../shared/utils/display-labels';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';
import { UserService } from '../../../core/services/user.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';

@Component({
  selector: 'app-assignment-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    DateInputComponent,
  ],
  templateUrl: './assignment-form.component.html',
  styleUrl: './assignment-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly equipmentService = inject(EquipmentService);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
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
  }

  submit(): void {
    const values = this.form.getRawValue();
    if (values.assignmentType === AssignmentType.User && !values.userId) {
      this.confirmDialog.error('Seleccione el usuario a asignar.');
      return;
    }
    if (values.assignmentType === AssignmentType.Department && !values.departmentId) {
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
        assignmentType: values.assignmentType,
        userId: values.assignmentType === AssignmentType.User ? values.userId ?? undefined : undefined,
        departmentId:
          values.assignmentType === AssignmentType.Department ? values.departmentId ?? undefined : undefined,
        startDate: values.startDate,
        observation: values.observation || undefined,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.confirmDialog.success('Asignación creada');
          void this.router.navigate(['/app/assignments']);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo crear la asignación'));
        },
      });
  }

  isUserType(): boolean {
    return this.form.controls.assignmentType.value === AssignmentType.User;
  }

  private todayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
