import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EquipmentStatus } from '../../../core/models/enums';
import { Equipment } from '../../../core/models/equipment.models';
import { EquipmentService } from '../../../core/services/equipment.service';
import { equipmentStatusLabelEs } from '../../../shared/utils/display-labels';
import { EquipmentFormComponent } from '../equipment-form/equipment-form.component';

type EquipmentRow = Equipment & {
  statusLabel: string;
};

@Component({
  selector: 'app-equipment-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './equipment-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EquipmentListComponent implements OnInit {
  private readonly equipmentService = inject(EquipmentService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<EquipmentRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<EquipmentRow>[] = [
    { field: 'id', header: 'ID Equipo', sortable: true },
    { field: 'internalCode', header: 'Código', sortable: true, filter: true },
    { field: 'serial', header: 'Número de Serie', sortable: true, filter: true },
    { field: 'barcode', header: 'Código de Barras', sortable: true },
    { field: 'statusLabel', header: 'Estado', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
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

  onRowSelect(row: EquipmentRow): void {
    void this.router.navigate(['/app/equipment', row.id]);
  }

  openCreateEquipment(): void {
    const dialogRef = this.dialog.open(EquipmentFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.reload();
    });
  }
}
