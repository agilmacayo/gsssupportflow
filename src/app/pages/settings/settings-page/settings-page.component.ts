import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { CatalogItem, CatalogResource } from '../../../core/models/catalog.models';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';

const CATALOG_OPTIONS: { label: string; value: CatalogResource }[] = [
  { label: 'Brands', value: 'brands' },
  { label: 'Models', value: 'models' },
  { label: 'Colors', value: 'colors' },
  { label: 'Locations', value: 'locations' },
  { label: 'Departments', value: 'departments' },
  { label: 'Ticket types', value: 'ticket-types' },
  { label: 'Ticket priorities', value: 'ticket-priorities' },
];

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    PageHeaderComponent,
  ],
  templateUrl: './settings-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly catalogService = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly catalogOptions = CATALOG_OPTIONS;
  readonly items = signal<CatalogItem[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly resourceControl = this.fb.nonNullable.control<CatalogResource>('brands');

  readonly itemForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
  });

  ngOnInit(): void {
    this.loadCatalog(this.resourceControl.value);
    this.resourceControl.valueChanges.subscribe((r) => this.loadCatalog(r));
  }

  loadCatalog(resource: CatalogResource): void {
    this.loading.set(true);
    this.catalogService.getAll(resource).subscribe({
      next: (data) => {
        this.items.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  addItem(): void {
    if (this.itemForm.invalid) return;
    this.saving.set(true);
    this.catalogService.create(this.resourceControl.value, this.itemForm.getRawValue()).subscribe({
      next: () => {
        this.itemForm.reset();
        this.saving.set(false);
        this.confirmDialog.success('Catalog item created');
        this.loadCatalog(this.resourceControl.value);
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.confirmDialog.error(err.message || 'Failed');
      },
    });
  }

  deleteItem(item: CatalogItem): void {
    void this.confirmDialog.confirm('Delete item', `Delete "${item.name}"?`).then((ok) => {
      if (!ok) return;
      this.catalogService.delete(this.resourceControl.value, item.id).subscribe({
        next: () => {
          this.confirmDialog.success('Item deleted');
          this.loadCatalog(this.resourceControl.value);
        },
        error: (err: Error) => this.confirmDialog.error(err.message || 'Delete failed'),
      });
    });
  }
}
