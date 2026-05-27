import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Ticket } from '../../../core/models/ticket.models';
import { PermissionService } from '../../../core/services/permission.service';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketService } from '../../../core/services/ticket.service';
import { formatDateTimeEs } from '../../../shared/utils/display-labels';

type TicketRow = Ticket & { createdAtDisplay: string };

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent],
  templateUrl: './ticket-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketListComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  private readonly permissionService = inject(PermissionService);
  readonly ticketModal = inject(TicketCreateModalService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'ticketTypeName', header: 'Categoría', sortable: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true, cellType: 'priority' },
    { field: 'assignedUserName', header: 'Asignado a', sortable: true },
    { field: 'createdAtDisplay', header: 'Fecha Creación', sortable: true },
  ];

  ngOnInit(): void {
    this.ticketService.getAll().subscribe({
      next: (data) => {
        this.tickets.set(
          data.map((t) => ({
            ...t,
            createdAtDisplay: formatDateTimeEs(t.createdAt),
          })),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  canCreateTicket(): boolean {
    return this.permissionService.hasPermission('Tickets.Create');
  }

  onRowSelect(row: TicketRow): void {
    void this.router.navigate(['/app/tickets', row.id]);
  }
}
