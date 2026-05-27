import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Consumable } from '../../../core/models/inventory.models';
import { InventoryService } from '../../../core/services/inventory.service';
import { stockLevelLabel } from '../../../shared/utils/display-labels';
import { ConsumableFormComponent } from '../consumable-form/consumable-form.component';

type ConsumableRow = Consumable & {
  stockLabel: string;
  stockClass: string;
};

@Component({
  selector: 'app-consumable-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './consumable-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsumableListComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<ConsumableRow[]>([]);
  readonly loading = signal(true);
  readonly searchFilter = signal('');
  readonly stockFilter = signal<string>('');

  readonly stockOptions = [
    { value: '', label: 'Todos' },
    { value: 'low', label: 'Bajo stock' },
    { value: 'ok', label: 'Stock normal' },
  ];

  readonly filteredItems = computed(() => {
    let list = this.items();
    const stock = this.stockFilter();
    const q = this.searchFilter().trim().toLowerCase();
    if (stock === 'low') {
      list = list.filter((c) => c.currentStock < c.minimumStock);
    } else if (stock === 'ok') {
      list = list.filter((c) => c.currentStock >= c.minimumStock);
    }
    if (q) {
      list = list.filter(
        (c) => c.name.toLowerCase().includes(q) || c.sku?.toLowerCase().includes(q) || String(c.id).includes(q),
      );
    }
    return list;
  });

  readonly columns: TableColumn<ConsumableRow>[] = [
    { field: 'name', header: 'Consumible', sortable: true, filter: true },
    { field: 'sku', header: 'SKU', sortable: true },
    { field: 'currentStock', header: 'Stock Actual', sortable: true },
    { field: 'minimumStock', header: 'Stock Mínimo', sortable: true },
    { field: 'stockLabel', header: 'Estado', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.inventoryService.getConsumables().subscribe({
      next: (data) => {
        this.items.set(
          data.map((c) => {
            const level = stockLevelLabel(c.currentStock, c.minimumStock);
            const stockClass =
              level === 'Crítico' ? 'badge-high' : level === 'Advertencia' ? 'badge-medium' : 'badge-active';
            return { ...c, stockLabel: level, stockClass };
          }) as ConsumableRow[],
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  clearFilters(): void {
    this.searchFilter.set('');
    this.stockFilter.set('');
  }

  onRowSelect(row: ConsumableRow): void {
    this.openConsumableModal(row.id);
  }

  openConsumableModal(id?: number): void {
    const dialogRef = this.dialog.open(ConsumableFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: { id },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.reload();
    });
  }

  neverDelete(): boolean {
    return false;
  }
}
