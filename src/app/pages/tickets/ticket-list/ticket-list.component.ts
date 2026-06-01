import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Ticket } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { PermissionService } from '../../../core/services/permission.service';
import { TicketService } from '../../../core/services/ticket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { TicketStatusCode } from '../../../core/models/enums';
import { formatDateTimeEs, ticketStatusLabelEs } from '../../../shared/utils/display-labels';
import { canAdminDeleteTicket } from '../../../shared/utils/ticket-delete.util';
import { ticketApiRef, ticketDetailPath } from '../../../shared/utils/ticket-route.util';

type TicketRow = Ticket & {
  createdAtDisplay: string;
  statusLabel: string;
};

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent],
  templateUrl: './ticket-list.component.html',
  styleUrl: './ticket-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketListComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly permissionService = inject(PermissionService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'createdByUserName', header: 'Solicitante', sortable: true, filter: true },
    { field: 'ticketTypeName', header: 'Categoría', sortable: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true, cellType: 'priority' },
    { field: 'statusLabel', header: 'Estado', sortable: true },
    { field: 'assignedUserName', header: 'Asignado a', sortable: true },
    { field: 'createdAtDisplay', header: 'Fecha Creación', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  onRowSelect(row: TicketRow): void {
    void this.router.navigate(ticketDetailPath(row));
  }

  /** Muestra el icono eliminar (la regla de negocio se valida al hacer clic). */
  readonly showDeleteAction = (): boolean => this.permissionService.hasPermission('Tickets.Delete');

  deleteTicket(row: TicketRow): void {
    if (!this.showDeleteAction()) {
      return;
    }
    if (!canAdminDeleteTicket(row)) {
      void this.confirmDialog.error(
        'Solo se pueden eliminar tickets abiertos que no han sido tomados ni cerrados.',
      );
      return;
    }
    void this.confirmDialog
      .confirm('Eliminar ticket', `¿Eliminar el ticket «${row.title}»? Esta acción no se puede deshacer.`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.ticketService.delete(ticketApiRef(row)).subscribe({
          next: () => {
            this.confirmDialog.success('Ticket eliminado');
            this.reload();
          },
          error: (err: unknown) =>
            this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo eliminar el ticket')),
        });
      });
  }

  private reload(): void {
    this.loading.set(true);
    this.ticketService.getAll().subscribe({
      next: (data) => {
        this.tickets.set(data.map((t) => this.toRow(t)));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private toRow(t: Ticket): TicketRow {
    const status = this.normalizeStatus(t.status);
    return {
      ...t,
      status,
      statusLabel: ticketStatusLabelEs(status),
      createdAtDisplay: formatDateTimeEs(t.createdAt),
    };
  }

  private normalizeStatus(status: TicketStatusCode | string | number): TicketStatusCode {
    if (typeof status === 'number') {
      return status as TicketStatusCode;
    }
    const key = String(status);
    const byName: Record<string, TicketStatusCode> = {
      Open: TicketStatusCode.Open,
      Taken: TicketStatusCode.Taken,
      InProgress: TicketStatusCode.InProgress,
      Pending: TicketStatusCode.Pending,
      Resolved: TicketStatusCode.Resolved,
      Closed: TicketStatusCode.Closed,
    };
    return byName[key] ?? (Number(status) as TicketStatusCode);
  }
}
