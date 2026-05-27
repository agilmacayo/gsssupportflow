import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { EquipmentTemplate } from '../../../core/models/equipment.models';
import { EquipmentService } from '../../../core/services/equipment.service';

type TemplateRow = EquipmentTemplate & Record<string, unknown>;

@Component({
  selector: 'app-template-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule, RouterLink, HasPermissionDirective],
  templateUrl: './template-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TemplateListComponent implements OnInit {
  private readonly equipmentService = inject(EquipmentService);
  private readonly router = inject(Router);

  readonly items = signal<TemplateRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<TemplateRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'name', header: 'Name', sortable: true, filter: true },
    { field: 'cpu', header: 'CPU', sortable: true },
    { field: 'ram', header: 'RAM', sortable: true },
    { field: 'storage', header: 'Storage', sortable: true },
  ];

  ngOnInit(): void {
    this.equipmentService.getTemplates().subscribe({
      next: (data) => {
        this.items.set(data as TemplateRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onRowSelect(row: TemplateRow): void {
    void this.router.navigate(['/app/equipment-serialization', row.id, 'edit']);
  }
}
