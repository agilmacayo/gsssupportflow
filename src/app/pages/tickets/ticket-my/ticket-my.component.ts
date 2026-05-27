import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { SessionService } from '../../../core/auth/session.service';
import { TicketStatusCode } from '../../../core/models/enums';
import { Ticket } from '../../../core/models/ticket.models';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketService } from '../../../core/services/ticket.service';
import { formatDateTimeEs, ticketStatusLabelEs } from '../../../shared/utils/display-labels';

type TicketRow = Ticket & {
  statusLabel: string;
  createdAtDisplay: string;
};

@Component({
  selector: 'app-ticket-my',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, HasPermissionDirective],
  templateUrl: './ticket-my.component.html',
  styleUrl: './ticket-my.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketMyComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  readonly ticketModal = inject(TicketCreateModalService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'ticketTypeName', header: 'Categoría', sortable: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true, cellType: 'priority' },
    { field: 'statusLabel', header: 'Estado', sortable: true },
    { field: 'createdAtDisplay', header: 'Fecha Creación', sortable: true },
  ];

  readonly kpiCards = computed(() => {
    const list = this.tickets();
    const count = (s: TicketStatusCode) => list.filter((t) => t.status === s).length;
    return [
      { label: 'Mis Tickets Abiertos', value: count(TicketStatusCode.Open), color: '#0061d5' },
      { label: 'En Proceso', value: count(TicketStatusCode.InProgress), color: '#d97706' },
      { label: 'En Espera', value: count(TicketStatusCode.Pending), color: '#7c3aed' },
      { label: 'Resueltos', value: count(TicketStatusCode.Resolved), color: '#059669' },
      { label: 'Cerrados', value: count(TicketStatusCode.Closed), color: '#0a2d6e' },
    ];
  });

  ngOnInit(): void {
    const userId = this.sessionService.currentUser()?.id;
    this.ticketService.getAll().subscribe({
      next: (data) => {
        const mine = data.filter((t) => t.createdByUserId === userId || t.assignedUserId === userId);
        this.tickets.set(mine.map((t) => this.toRow(t)));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onRowSelect(row: TicketRow): void {
    void this.router.navigate(['/app/tickets', row.id]);
  }

  private toRow(t: Ticket): TicketRow {
    return {
      ...t,
      statusLabel: ticketStatusLabelEs(t.status),
      createdAtDisplay: formatDateTimeEs(t.createdAt),
    };
  }
}
