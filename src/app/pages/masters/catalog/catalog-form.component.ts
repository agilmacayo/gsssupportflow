import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { CatalogItem, CreateCatalogItem, EquipmentCatalogResource } from '../../../core/models/catalog.models';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';

export interface CatalogFormDialogData {
  resource: EquipmentCatalogResource;
  item?: CatalogItem | null;
}

@Component({
  selector: 'app-catalog-form',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, MatDialogModule],
  templateUrl: './catalog-form.component.html',
  styleUrl: './catalog-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly catalogService = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly dialogRef = inject(MatDialogRef<CatalogFormComponent>);
  readonly data = inject<CatalogFormDialogData>(MAT_DIALOG_DATA);

  readonly saving = signal(false);
  readonly brands = signal<CatalogItem[]>([]);
  readonly isEdit = !!this.data.item?.id;

  readonly titleMap: Record<EquipmentCatalogResource, string> = {
    brands: 'marca',
    models: 'modelo',
    colors: 'color',
  };

  readonly form = this.fb.nonNullable.group({
    name: [this.data.item?.name ?? '', [Validators.required, Validators.maxLength(100)]],
    brandId: [this.data.item?.brandId ?? (null as number | null)],
    hexCode: [this.data.item?.hexCode ?? ''],
  });

  ngOnInit(): void {
    if (this.data.resource === 'models') {
      this.form.controls.brandId.setValidators([Validators.required]);
      this.catalogService.getAll('brands').subscribe({
        next: (items) => this.brands.set(items),
        error: () => this.brands.set([]),
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    const dto: CreateCatalogItem = {
      name: raw.name.trim(),
    };
    if (this.data.resource === 'models') {
      dto.brandId = Number(raw.brandId);
    }
    if (this.data.resource === 'colors' && raw.hexCode.trim()) {
      dto.hexCode = raw.hexCode.trim();
    }

    this.saving.set(true);
    const request$ = this.isEdit
      ? this.catalogService.update(this.data.resource, this.data.item!.id, dto)
      : this.catalogService.create(this.data.resource, dto);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.confirmDialog.success(this.isEdit ? 'Registro actualizado' : 'Registro creado');
        this.dialogRef.close(true);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo guardar el registro'));
      },
    });
  }

  showBrandField(): boolean {
    return this.data.resource === 'models';
  }

  showHexField(): boolean {
    return this.data.resource === 'colors';
  }
}
