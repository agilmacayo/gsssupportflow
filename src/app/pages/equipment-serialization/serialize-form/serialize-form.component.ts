import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import QRCode from 'qrcode';
import { CreateEquipment, EquipmentTemplate } from '../../../core/models/equipment.models';
import { EquipmentStatus } from '../../../core/models/enums';
import { EquipmentService } from '../../../core/services/equipment.service';
import { CatalogSelectComponent } from '../../../shared/components/catalog-select/catalog-select.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';

@Component({
  selector: 'app-serialize-form',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, MatButtonModule, PageHeaderComponent, CatalogSelectComponent],
  templateUrl: './serialize-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SerializeFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly equipmentService = inject(EquipmentService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);

  templates = signal<EquipmentTemplate[]>([]);
  qrDataUrl = signal('');

  form = this.fb.group({
    internalCode: ['', Validators.required],
    serial: ['', Validators.required],
    barcode: [''],
    templateId: [null as number | null, Validators.required],
    brandId: [null as number | null, Validators.required],
    modelId: [null as number | null, Validators.required],
    colorId: [null as number | null, Validators.required],
    locationId: [null as number | null, Validators.required],
    status: [EquipmentStatus.Available, Validators.required],
  });

  ngOnInit(): void {
    this.equipmentService.getTemplates().subscribe((t) => this.templates.set(t));
  }

  async updateQr(): Promise<void> {
    const serial = this.form.value.serial ?? '';
    if (!serial) return;
    this.qrDataUrl.set(await QRCode.toDataURL(serial, { width: 200 }));
  }

  submit(): void {
    if (this.form.invalid) return;
    const dto = this.form.getRawValue() as CreateEquipment;
    this.equipmentService.create(dto).subscribe({
      next: () => {
        this.confirm.success('Equipo serializado correctamente');
        void this.router.navigate(['/app/equipment']);
      },
      error: (err: unknown) =>
        this.confirm.error(getApiErrorMessage(err, 'No se pudo crear el equipo')),
    });
  }
}
