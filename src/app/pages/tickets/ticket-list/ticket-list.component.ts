import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { Ticket } from '../../../core/models/ticket.models';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketService } from '../../../core/services/ticket.service';

type TicketRow = Ticket & Record<string, unknown>;

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [
    PageHeaderComponent,
    DataTableComponent,
    MatButtonModule,
    RouterLink,
    HasPermissionDirective,
  ],
  templateUrl: './ticket-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketListComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  readonly ticketModal = inject(TicketCreateModalService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'id', header: 'ID Ticket', sortable: true },
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'ticketTypeName', header: 'Categoría', sortable: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true },
    { field: 'assignedUserName', header: 'Asignado a', sortable: true },
    { field: 'createdAt', header: 'Fecha Creación', sortable: true },
  ];

  ngOnInit(): void {
    this.ticketService.getAll().subscribe({
      next: (data) => {
        this.tickets.set(data as TicketRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onRowSelect(row: TicketRow): void {
    void this.router.navigate(['/app/tickets', row.id]);
  }
}
