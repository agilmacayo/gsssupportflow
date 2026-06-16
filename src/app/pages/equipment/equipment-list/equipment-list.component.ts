import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { EquipmentStatus } from '../../../core/models/enums';
import { Equipment } from '../../../core/models/equipment.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';
import { PermissionService } from '../../../core/services/permission.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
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
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly permissionService = inject(PermissionService);

  readonly items = signal<EquipmentRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<EquipmentRow>[] = [
    { field: 'internalCode', header: 'Código', sortable: true, filter: true },
    { field: 'serial', header: 'Número de serie', sortable: true, filter: true },
    { field: 'brandName', header: 'Marca', sortable: true, filter: true },
    { field: 'modelName', header: 'Modelo', sortable: true, filter: true },
    { field: 'colorName', header: 'Color', sortable: true, filter: true },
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
            brandName: e.brandName ?? '—',
            modelName: e.modelName ?? '—',
            colorName: e.colorName ?? '—',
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
    this.openEquipmentModal();
  }

  editEquipment(row: EquipmentRow): void {
    this.openEquipmentModal(row.id);
  }

  deleteEquipment(row: EquipmentRow): void {
    void this.confirmDialog
      .confirm('Eliminar equipo', `¿Eliminar el equipo «${row.internalCode}»?`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.equipmentService.delete(row.id).subscribe({
          next: () => {
            this.confirmDialog.success('Equipo eliminado');
            this.reload();
          },
          error: (err: unknown) =>
            this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo eliminar el equipo')),
        });
      });
  }

  canEditEquipment = (): boolean => this.permissionService.hasPermission('Equipment.Edit');

  canDeleteEquipment = (): boolean => this.permissionService.hasPermission('Equipment.Delete');

  private openEquipmentModal(id?: number): void {
    const dialogRef = this.dialog.open(EquipmentFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: id != null ? { id } : undefined,
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.reload();
      }
    });
  }
}
