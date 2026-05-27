import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { PrinterRefill } from '../../../core/models/inventory.models';
import { InventoryService } from '../../../core/services/inventory.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-printer-refill-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule],
  templateUrl: './printer-refill-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrinterRefillListComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);

  items = signal<PrinterRefill[]>([]);
  columns: TableColumn<PrinterRefill>[] = [
    { field: 'id', header: 'ID' },
    { field: 'printerName', header: 'Printer' },
    { field: 'consumableId', header: 'Consumable ID' },
    { field: 'quantity', header: 'Quantity' },
    { field: 'refilledAt', header: 'Refilled At' },
  ];

  ngOnInit(): void {
    this.inventoryService.getPrinterRefills().subscribe((data) => this.items.set(data));
  }
}
