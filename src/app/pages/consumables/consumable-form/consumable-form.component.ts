import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { InventoryService } from '../../../core/services/inventory.service';

@Component({
  selector: 'app-consumable-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule],
  templateUrl: './consumable-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .dialog-header{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;padding:1.25rem 1.5rem;border-bottom:1px solid #e2e8f0;background:#fff}
    .header-text h2{margin:0 0 .35rem;font-size:1.25rem;font-weight:700;color:#0a2d6e;text-align:left}
    .header-text p{margin:0;font-size:.875rem;color:#64748b;line-height:1.45}
    .close-btn{border:none;background:#f1f5f9;color:#64748b;border-radius:10px;padding:.4rem;cursor:pointer;display:flex;flex-shrink:0}
    .close-btn:hover{background:#e2e8f0;color:#1e293b}
    .form-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem}
    .form-field{display:flex;flex-direction:column;gap:.5rem;margin-bottom:1rem}
    .form-field.full-width{grid-column:1 / -1}
    .form-field label{font-size:.875rem;font-weight:600;color:#1e293b}
    .form-field .req{color:#dc2626}
    .form-field input{padding:.75rem 1rem;border:1px solid #cbd5e1;border-radius:6px;font-size:.9375rem;font-family:inherit}
    .form-field input:focus{outline:none;border-color:#0061d5;box-shadow:0 0 0 3px rgba(0,97,213,.1)}
    .form-footer{display:flex;justify-content:flex-end;gap:.75rem;margin-top:.5rem;padding-top:1.25rem;border-top:1px solid #e2e8f0}
    .btn-cancel{background:#fff;border:1px solid #cbd5e1;color:#0f172a;padding:.5rem 1rem;border-radius:6px;font-weight:500;font-size:.875rem;cursor:pointer}
    .btn-save{background:#0061d5;border:none;color:#fff;padding:.5rem 1.25rem;border-radius:6px;font-weight:500;font-size:.875rem;cursor:pointer}
    .btn-save:disabled{opacity:.7;cursor:not-allowed}
    .alert-error{background:#fee2e2;border:1px solid #fecaca;color:#991b1b;border-radius:8px;padding:.75rem 1rem;margin-bottom:1rem;font-size:.86rem}
  `],
})
export class ConsumableFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly inventoryService = inject(InventoryService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialogRef = inject(MatDialogRef<ConsumableFormComponent>, { optional: true });
  private readonly dialogData = inject<{ id?: number }>(MAT_DIALOG_DATA, { optional: true });

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly validationAlert = signal('');
  private consumableId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    sku: [''],
    unit: [''],
    currentStock: [0, Validators.required],
    minimumStock: [0, Validators.required],
  });

  ngOnInit(): void {
    const routeId = this.route.snapshot.paramMap.get('id');
    const id = this.dialogData?.id ? String(this.dialogData.id) : routeId;
    if (id) {
      this.isEdit.set(true);
      this.consumableId = +id;
      this.inventoryService.getConsumable(this.consumableId).subscribe((c) => this.form.patchValue(c));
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
      this.isEdit() && this.consumableId
        ? this.inventoryService.updateConsumable(this.consumableId, dto)
        : this.inventoryService.createConsumable(dto);
    req.subscribe({
      next: () => {
        this.loading.set(false);
        this.validationAlert.set('');
        this.confirmDialog.success('Consumable saved');
        if (this.dialogRef) {
          this.dialogRef.close(true);
        } else {
          void this.router.navigate(['/app/consumables']);
        }
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'Save failed');
      },
    });
  }

  closeForm(): void {
    if (this.dialogRef) {
      this.dialogRef.close(false);
    } else {
      void this.router.navigate(['/app/consumables']);
    }
  }
}
