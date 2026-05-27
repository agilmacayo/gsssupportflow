import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { PurchaseRequest } from '../../../core/models/inventory.models';
import { InventoryService } from '../../../core/services/inventory.service';

type PurchaseRow = PurchaseRequest & Record<string, unknown>;

@Component({
  selector: 'app-inventory-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule],
  templateUrl: './inventory-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryListComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);

  readonly items = signal<PurchaseRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<PurchaseRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'title', header: 'Title', sortable: true, filter: true },
    { field: 'status', header: 'Status', sortable: true },
    { field: 'requestedByUserName', header: 'Requested by', sortable: true },
    { field: 'estimatedCost', header: 'Est. cost', sortable: true },
    { field: 'createdAt', header: 'Created', sortable: true },
  ];

  ngOnInit(): void {
    this.inventoryService.getPurchaseRequests().subscribe({
      next: (data) => {
        this.items.set(data as unknown as PurchaseRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
