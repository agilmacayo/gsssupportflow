import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { AssignmentType } from '../../../core/models/enums';
import { assignmentTypeOptions } from '../../../shared/utils/display-labels';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';

@Component({
  selector: 'app-assignment-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, RouterLink, PageHeaderComponent],
  templateUrl: './assignment-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignmentFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly equipmentService = inject(EquipmentService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);

  readonly typeOptions = assignmentTypeOptions();

  readonly form = this.fb.nonNullable.group({
    equipmentId: [0, Validators.required],
    assignmentType: [AssignmentType.User, Validators.required],
    userId: [0],
    departmentId: [0],
    locationId: [0],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.equipmentService.createAssignment(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        this.confirmDialog.success('Asignación creada');
        void this.router.navigate(['/app/assignments']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'No se pudo crear la asignación');
      },
    });
  }
}
