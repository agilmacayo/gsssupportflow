import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../../../core/auth/session.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Ticket } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { PermissionService } from '../../../core/services/permission.service';
import { TicketService } from '../../../core/services/ticket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { formatDateTimeEs } from '../../../shared/utils/display-labels';
import { canAdminDeleteTicket } from '../../../shared/utils/ticket-delete.util';
import { ticketApiRef, ticketDetailPath } from '../../../shared/utils/ticket-route.util';

type TicketRow = Ticket & { createdAtDisplay: string };

@Component({
  selector: 'app-ticket-take-cases',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent],
  templateUrl: './ticket-take-cases.component.html',
  styleUrl: './ticket-take-cases.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketTakeCasesComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly sessionService = inject(SessionService);
  readonly permissionService = inject(PermissionService);

  /** Técnico: detalle solo tras Tomar Caso (asignación). Admin puede abrir antes. */
  readonly canOpenDetail = computed(() => !this.sessionService.isTechnician());

  /** Solo administradores (no técnicos) pueden eliminar en esta pantalla. */
  readonly canAdminDeleteOnTakeCases = computed(
    () =>
      !this.sessionService.isTechnician() &&
      (this.sessionService.isMasterAdmin() ||
        this.permissionService.hasPermission('Tickets.ViewAll')) &&
      this.permissionService.hasPermission('Tickets.Delete'),
  );

  readonly showActionsColumn = computed(
    () => this.canOpenDetail() || this.canAdminDeleteOnTakeCases(),
  );

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);
  readonly takingApiRef = signal<string | null>(null);

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'createdByUserName', header: 'Solicitante', sortable: true, filter: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true, cellType: 'priority' },
    { field: 'createdAtDisplay', header: 'Fecha Creación', sortable: true },
  ];

  readonly rowActionLabelFn = (row: TicketRow): string =>
    this.takingApiRef() === ticketApiRef(row) ? 'Tomando...' : 'Tomar Caso';

  readonly isRowActionDisabled = (row: TicketRow): boolean =>
    this.takingApiRef() === ticketApiRef(row);

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.ticketService.getTakeCases().subscribe({
      next: (data) => {
        this.tickets.set(data.map((t) => ({ ...t, createdAtDisplay: formatDateTimeEs(t.createdAt) })));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  takeCase(ticket: TicketRow): void {
    void this.confirmDialog
      .confirm('Tomar caso', `¿Desea tomar el caso INC-${ticket.id}?`)
      .then((confirmed) => {
        if (!confirmed) {
          return;
        }
        const apiRef = ticketApiRef(ticket);
        this.takingApiRef.set(apiRef);
        this.ticketService.takeCase(apiRef).subscribe({
          next: () => {
            this.takingApiRef.set(null);
            this.confirmDialog.success('Caso tomado correctamente');
            if (this.sessionService.isTechnician()) {
              void this.router.navigate(ticketDetailPath(ticket));
              return;
            }
            this.reload();
          },
          error: (err: Error) => {
            this.takingApiRef.set(null);
            this.confirmDialog.error(err.message || 'No se pudo tomar el caso');
          },
        });
      });
  }

  onRowSelect(row: TicketRow): void {
    if (!this.canOpenDetail()) {
      return;
    }
    void this.router.navigate(ticketDetailPath(row));
  }

  readonly canDeleteRow = (): boolean => this.canAdminDeleteOnTakeCases();

  deleteTicket(row: TicketRow): void {
    if (!this.canAdminDeleteOnTakeCases()) {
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
}
