import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { PurchaseRequest } from '../../../core/models/inventory.models';
import { InventoryService } from '../../../core/services/inventory.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';

@Component({
  selector: 'app-purchase-request-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule, RouterLink, HasPermissionDirective],
  templateUrl: './purchase-request-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurchaseRequestListComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);

  items = signal<PurchaseRequest[]>([]);
  columns: TableColumn<PurchaseRequest>[] = [
    { field: 'id', header: 'ID' },
    { field: 'title', header: 'Title' },
    { field: 'status', header: 'Status' },
    { field: 'requestedByUserName', header: 'Requested By' },
    { field: 'createdAt', header: 'Created' },
  ];

  ngOnInit(): void {
    this.inventoryService.getPurchaseRequests().subscribe((data) => this.items.set(data));
  }
}
