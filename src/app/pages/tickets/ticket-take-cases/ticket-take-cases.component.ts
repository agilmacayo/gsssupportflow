import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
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
import { ticketApiRef, ticketDetailPath, ticketMatchesRef } from '../../../shared/utils/ticket-route.util';

type TicketRow = Ticket & { createdAtDisplay: string };

const HIGHLIGHT_DURATION_MS = 5_000;

@Component({
  selector: 'app-ticket-take-cases',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent],
  templateUrl: './ticket-take-cases.component.html',
  styleUrl: './ticket-take-cases.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketTakeCasesComponent implements OnInit, OnDestroy {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private highlightTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly hostRef = viewChild<ElementRef<HTMLElement>>('host');
  readonly sessionService = inject(SessionService);
  readonly permissionService = inject(PermissionService);

  /** Técnico: detalle solo tras Tomar Caso (asignación). Admin puede abrir antes. */
  readonly canOpenDetail = computed(() => !this.sessionService.hasTechnicianTicketWorkflow());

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
  readonly highlightRef = signal<string | null>(null);

  readonly isRowHighlighted = (row: TicketRow): boolean => {
    const ref = this.highlightRef();
    return ref ? ticketMatchesRef(row, ref) : false;
  };

  readonly rowTrackKeyFn = (row: TicketRow): string => ticketApiRef(row);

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
    this.route.queryParamMap.subscribe((params) => {
      const highlight = params.get('highlight')?.trim() ?? null;
      if (highlight) {
        this.startHighlight(highlight);
      }
    });
    this.reload();
  }

  ngOnDestroy(): void {
    this.clearHighlightTimer();
  }

  private startHighlight(ref: string): void {
    this.highlightRef.set(ref);
    this.clearHighlightTimer();
    this.highlightTimer = setTimeout(() => this.clearHighlight(), HIGHLIGHT_DURATION_MS);
  }

  private clearHighlight(): void {
    this.highlightRef.set(null);
    this.clearHighlightTimer();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { highlight: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private clearHighlightTimer(): void {
    if (this.highlightTimer) {
      clearTimeout(this.highlightTimer);
      this.highlightTimer = null;
    }
  }

  private scrollToHighlightedRow(): void {
    const ref = this.highlightRef();
    if (!ref) {
      return;
    }

    const match = this.tickets().find((ticket) => ticketMatchesRef(ticket, ref));
    if (!match) {
      return;
    }

    const host = this.hostRef()?.nativeElement;
    const rowKey = ticketApiRef(match);
    const row =
      host?.querySelector<HTMLElement>(`tr[data-row-key="${CSS.escape(rowKey)}"]`) ??
      host?.querySelector<HTMLElement>('tr.row-highlight-pulse');

    row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  reload(): void {
    this.loading.set(true);
    this.ticketService.getTakeCases().subscribe({
      next: (data) => {
        this.tickets.set(data.map((t) => ({ ...t, createdAtDisplay: formatDateTimeEs(t.createdAt) })));
        this.loading.set(false);
        if (this.highlightRef()) {
          setTimeout(() => this.scrollToHighlightedRow(), 150);
        }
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
            if (this.sessionService.hasTechnicianTicketWorkflow()) {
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
