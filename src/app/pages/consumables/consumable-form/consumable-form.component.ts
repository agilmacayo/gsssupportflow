import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { InventoryService } from '../../../core/services/inventory.service';

@Component({
  selector: 'app-consumable-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, RouterLink, PageHeaderComponent],
  templateUrl: './consumable-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsumableFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly inventoryService = inject(InventoryService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  private consumableId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    sku: [''],
    unit: [''],
    currentStock: [0, Validators.required],
    minimumStock: [0, Validators.required],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.consumableId = +id;
      this.inventoryService.getConsumable(this.consumableId).subscribe((c) => this.form.patchValue(c));
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const dto = this.form.getRawValue();
    const req =
      this.isEdit() && this.consumableId
        ? this.inventoryService.updateConsumable(this.consumableId, dto)
        : this.inventoryService.createConsumable(dto);
    req.subscribe({
      next: () => {
        this.loading.set(false);
        this.confirmDialog.success('Consumable saved');
        void this.router.navigate(['/app/consumables']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'Save failed');
      },
    });
  }
}
