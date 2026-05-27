import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { EquipmentStatus } from '../../../core/models/enums';
import { Equipment } from '../../../core/models/equipment.models';
import { EquipmentService } from '../../../core/services/equipment.service';
import { equipmentStatusLabelEs } from '../../../shared/utils/display-labels';

type EquipmentRow = Equipment & {
  statusLabel: string;
};

@Component({
  selector: 'app-equipment-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, RouterLink, FormsModule, HasPermissionDirective],
  templateUrl: './equipment-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipmentListComponent implements OnInit {
  private readonly equipmentService = inject(EquipmentService);
  private readonly router = inject(Router);

  readonly items = signal<EquipmentRow[]>([]);
  readonly loading = signal(true);
  readonly searchFilter = signal('');
  readonly statusFilter = signal<string>('');

  readonly statusOptions = [
    { value: '', label: 'Todos' },
    { value: String(EquipmentStatus.Available), label: 'Activo' },
    { value: String(EquipmentStatus.Assigned), label: 'En uso' },
    { value: String(EquipmentStatus.Maintenance), label: 'En reparación' },
    { value: String(EquipmentStatus.Retired), label: 'Inactivo' },
  ];

  readonly filteredItems = computed(() => {
    let list = this.items();
    const status = this.statusFilter();
    const q = this.searchFilter().trim().toLowerCase();
    if (status) list = list.filter((e) => String(e.status) === status);
    if (q) {
      list = list.filter(
        (e) =>
          e.internalCode?.toLowerCase().includes(q) ||
          e.serial?.toLowerCase().includes(q) ||
          String(e.id).includes(q) ||
          e.barcode?.toLowerCase().includes(q),
      );
    }
    return list;
  });

  readonly columns: TableColumn<EquipmentRow>[] = [
    { field: 'id', header: 'ID Equipo', sortable: true },
    { field: 'internalCode', header: 'Código', sortable: true, filter: true },
    { field: 'serial', header: 'Número de Serie', sortable: true, filter: true },
    { field: 'barcode', header: 'Código de Barras', sortable: true },
    { field: 'statusLabel', header: 'Estado', sortable: true },
  ];

  ngOnInit(): void {
    this.equipmentService.getAll().subscribe({
      next: (data) => {
        this.items.set(
          data.map((e) => ({
            ...e,
            statusLabel: equipmentStatusLabelEs(e.status),
          })) as EquipmentRow[],
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  clearFilters(): void {
    this.searchFilter.set('');
    this.statusFilter.set('');
  }

  onRowSelect(row: EquipmentRow): void {
    void this.router.navigate(['/app/equipment', row.id]);
  }
}
