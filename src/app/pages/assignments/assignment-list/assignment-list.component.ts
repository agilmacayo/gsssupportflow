import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { EquipmentAssignment } from '../../../core/models/equipment.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';

type AssignmentRow = EquipmentAssignment & Record<string, unknown>;

@Component({
  selector: 'app-assignment-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule, RouterLink, HasPermissionDirective],
  templateUrl: './assignment-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignmentListComponent implements OnInit {
  private readonly equipmentService = inject(EquipmentService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly items = signal<AssignmentRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<AssignmentRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'equipmentId', header: 'Equipo', sortable: true },
    { field: 'assignmentType', header: 'Tipo', sortable: true },
    { field: 'assignedAt', header: 'Asignado', sortable: true },
    { field: 'endedAt', header: 'Finalizado', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.equipmentService.getAssignments().subscribe({
      next: (data) => {
        this.items.set(data as unknown as AssignmentRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  endAssignment(row: AssignmentRow): void {
    if (row.endedAt) return;
    void this.confirmDialog.confirm('Finalizar asignación', '¿Desea finalizar esta asignación?').then((ok) => {
      if (!ok) return;
      this.equipmentService.endAssignment(row.id).subscribe({
        next: () => {
          this.confirmDialog.success('Asignación finalizada');
          this.reload();
        },
        error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo finalizar la asignación'),
      });
    });
  }
}
