import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { EquipmentAssignment } from '../../../core/models/equipment.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { EquipmentService } from '../../../core/services/equipment.service';
import { assignmentTypeKeyLabelEs, formatDateEs } from '../../../shared/utils/display-labels';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';

type AssignmentRow = EquipmentAssignment & {
  equipmentLabel: string;
  typeLabel: string;
  assigneeLabel: string;
  startDateLabel: string;
  endDateLabel: string;
};

@Component({
  selector: 'app-assignment-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, RouterLink, HasPermissionDirective],
  templateUrl: './assignment-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssignmentListComponent implements OnInit {
  private readonly equipmentService = inject(EquipmentService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly items = signal<AssignmentRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<AssignmentRow>[] = [
    { field: 'equipmentLabel', header: 'Equipo', sortable: true, filter: true },
    { field: 'typeLabel', header: 'Tipo', sortable: true, filter: true },
    { field: 'assigneeLabel', header: 'Asignado a', sortable: true, filter: true },
    { field: 'startDateLabel', header: 'Inicio', sortable: true },
    { field: 'endDateLabel', header: 'Fin', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.equipmentService.getAssignments().subscribe({
      next: (data) => {
        this.items.set(data.map((row) => this.toRow(row)));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  endAssignment(row: AssignmentRow): void {
    if (row.endDate) {
      return;
    }
    void this.confirmDialog.confirm('Finalizar asignación', '¿Desea finalizar esta asignación?').then((ok) => {
      if (!ok) {
        return;
      }
      this.equipmentService.endAssignment(row.id).subscribe({
        next: () => {
          this.confirmDialog.success('Asignación finalizada');
          this.reload();
        },
        error: (err: unknown) =>
          this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo finalizar la asignación')),
      });
    });
  }

  endActionLabel = (row: AssignmentRow): string => (row.endDate ? 'Cerrada' : 'Finalizar');

  isEndActionDisabled = (row: AssignmentRow): boolean => !!row.endDate;

  private toRow(row: EquipmentAssignment): AssignmentRow {
    const typeKey =
      row.assignmentType === 1 ? 'User' : row.assignmentType === 2 ? 'Department' : String(row.assignmentType);
    return {
      ...row,
      equipmentLabel: row.equipmentCode || `Equipo #${row.equipmentId}`,
      typeLabel: assignmentTypeKeyLabelEs(typeKey),
      assigneeLabel: row.userName ?? row.departmentName ?? '—',
      startDateLabel: formatDateEs(row.startDate),
      endDateLabel: formatDateEs(row.endDate),
    };
  }
}
