import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { CatalogSelectComponent } from '../../../shared/components/catalog-select/catalog-select.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EquipmentStatus } from '../../../core/models/enums';
import { equipmentStatusOptions } from '../../../shared/utils/display-labels';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';

@Component({
  selector: 'app-equipment-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    RouterLink,
    PageHeaderComponent,
    CatalogSelectComponent,
  ],
  templateUrl: './equipment-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly equipmentService = inject(EquipmentService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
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
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.equipmentId = +id;
      this.equipmentService.getById(this.equipmentId).subscribe((e) => this.form.patchValue(e));
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const dto = this.form.getRawValue();
    const req =
      this.isEdit() && this.equipmentId
        ? this.equipmentService.update(this.equipmentId, dto)
        : this.equipmentService.create(dto);
    req.subscribe({
      next: (e) => {
        this.loading.set(false);
        this.confirmDialog.success('Equipo guardado');
        void this.router.navigate(['/app/equipment', e.id]);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'No se pudo guardar el equipo');
      },
    });
  }
}
