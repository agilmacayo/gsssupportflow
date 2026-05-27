import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { InventoryMovement } from '../../../core/models/inventory.models';
import { InventoryService } from '../../../core/services/inventory.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-kardex-view',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent],
  templateUrl: './kardex-view.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KardexViewComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);

  consumableId = input.required<number>();
  items = signal<InventoryMovement[]>([]);
  columns: TableColumn<InventoryMovement>[] = [
    { field: 'id', header: 'ID' },
    { field: 'movementType', header: 'Type' },
    { field: 'quantity', header: 'Qty' },
    { field: 'balanceAfter', header: 'Balance' },
    { field: 'reference', header: 'Reference' },
    { field: 'createdAt', header: 'Date' },
  ];

  ngOnInit(): void {
    this.inventoryService.getKardex(this.consumableId()).subscribe((data) => this.items.set(data));
  }
}
