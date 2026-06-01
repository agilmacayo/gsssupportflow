import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { TicketStatusCode } from '../../../core/models/enums';
import { SessionService } from '../../../core/auth/session.service';
import { TokenService } from '../../../core/auth/token.service';
import { Ticket } from '../../../core/models/ticket.models';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { PermissionService } from '../../../core/services/permission.service';
import { TicketService } from '../../../core/services/ticket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { formatDateTimeEs, ticketStatusLabelEs } from '../../../shared/utils/display-labels';
import { isTicketRouteRef, ticketApiRef, ticketDetailPath } from '../../../shared/utils/ticket-route.util';
import {
  canEndUserEditTicket,
  isTicketTaken,
  ticketAssignedUserId,
  ticketCreatedByUserId,
  toUserId,
} from '../../../shared/utils/ticket-access';
import { canUserDeleteTicket } from '../../../shared/utils/ticket-delete.util';

type TicketListMode = 'active' | 'history';

type TicketRow = Ticket & {
  statusLabel: string;
  createdAtDisplay: string;
  /** Persona que tomó/asignó el caso; «—» si aún está abierto sin asignar. */
  takenByDisplay: string;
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
  readonly sessionService = inject(SessionService);
  private readonly tokenService = inject(TokenService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly permissionService = inject(PermissionService);
  private readonly destroyRef = inject(DestroyRef);
  readonly ticketModal = inject(TicketCreateModalService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly closedCount = signal(0);
  readonly loading = signal(true);
  readonly listMode = signal<TicketListMode>('active');

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'ticketTypeName', header: 'Categoría', sortable: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true, cellType: 'priority' },
    { field: 'statusLabel', header: 'Estado', sortable: true },
    { field: 'takenByDisplay', header: 'Tomado por', sortable: true, filter: true },
    { field: 'createdAtDisplay', header: 'Fecha Creación', sortable: true },
  ];

  readonly isHistoryView = computed(() => this.listMode() === 'history');

  readonly pageTitle = computed(() =>
    this.isHistoryView() ? 'Todos los tickets' : 'Mis Tickets',
  );

  readonly pageSubtitle = computed(() => {
    if (this.sessionService.isEndUser()) {
      return this.isHistoryView()
        ? 'Consulta histórica de sus solicitudes cerradas.'
        : 'Consulta y gestiona sus solicitudes de soporte activas.';
    }
    if (this.isHistoryView()) {
      return 'Consulta histórica de tickets cerrados asignados a usted.';
    }
    return 'Tickets asignados a usted que aún no están cerrados.';
  });

  readonly panelTitle = computed(() =>
    this.isHistoryView() ? 'Tickets cerrados' : 'Lista de mis tickets',
  );

  readonly emptyMessage = computed(() => {
    if (this.sessionService.isEndUser()) {
      return this.isHistoryView()
        ? 'No tiene solicitudes cerradas en su historial.'
        : 'No tiene solicitudes activas.';
    }
    return this.isHistoryView()
      ? 'No hay tickets cerrados en su historial.'
      : 'No hay tickets activos asignados a usted.';
  });

  readonly exportFileName = computed(() =>
    this.isHistoryView() ? 'todos-mis-tickets-cerrados' : 'mis-tickets',
  );

  readonly kpiCards = computed(() => {
    const list = this.tickets();
    const openCount = list.filter((t) => {
      const status = this.normalizeStatus(t.status);
      return status === TicketStatusCode.Open || status === TicketStatusCode.Taken;
    }).length;
    return [
      { label: 'Mis Tickets Abiertos', value: openCount, color: '#0061d5' },
      { label: 'Cerrados', value: this.closedCount(), color: '#0a2d6e' },
    ];
  });

  ngOnInit(): void {
    const mode = this.route.snapshot.data['listMode'] as TicketListMode | undefined;
    this.listMode.set(mode === 'history' ? 'history' : 'active');
    this.reload();
    this.ticketModal.ticketSaved$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reload());
  }

  reload(): void {
    this.loading.set(true);
    const userId = this.resolveUserId();
    if (!userId) {
      this.tickets.set([]);
      this.closedCount.set(0);
      this.loading.set(false);
      return;
    }

    const isHistory = this.isHistoryView();
    if (isHistory) {
      this.loadTicketList(userId, true);
      return;
    }

    const active$ = this.sessionService.isEndUser()
      ? this.ticketService.getByCreator(userId)
      : this.ticketService.getMyTickets();
    const closed$ = this.sessionService.isEndUser()
      ? this.ticketService.getByCreatorHistory(userId)
      : this.ticketService.getMyTicketsHistory();

    forkJoin({ active: active$, closed: closed$ }).subscribe({
      next: ({ active, closed }) => {
        this.applyActiveList(active, userId);
        this.closedCount.set(this.countClosed(closed, userId));
        this.loading.set(false);
      },
      error: () => {
        if (this.sessionService.isEndUser()) {
          this.loadEndUserTicketsFallback(userId);
          return;
        }
        this.loadMyTicketsFallback(userId);
      },
    });
  }

  private loadTicketList(userId: number, isHistory: boolean): void {
    const request$ = this.sessionService.isEndUser()
      ? isHistory
        ? this.ticketService.getByCreatorHistory(userId)
        : this.ticketService.getByCreator(userId)
      : isHistory
        ? this.ticketService.getMyTicketsHistory()
        : this.ticketService.getMyTickets();

    request$.subscribe({
      next: (data) => {
        const list = this.sessionService.isEndUser()
          ? this.filterEndUserTickets(data, userId)
          : this.filterTechnicianTickets(data, userId);
        this.tickets.set(list.map((t) => this.toRow(t)));
        this.closedCount.set(isHistory ? list.length : 0);
        this.loading.set(false);
      },
      error: () => {
        if (this.sessionService.isEndUser()) {
          this.loadEndUserTicketsFallback(userId);
          return;
        }
        this.loadMyTicketsFallback(userId);
      },
    });
  }

  private applyActiveList(data: Ticket[], userId: number): void {
    const list = this.sessionService.isEndUser()
      ? this.filterEndUserTickets(data, userId)
      : this.filterTechnicianTickets(data, userId);
    this.tickets.set(list.map((t) => this.toRow(t)));
  }

  private countClosed(data: Ticket[], userId: number): number {
    if (this.sessionService.isEndUser()) {
      return this.filterEndUserTickets(data, userId, 'history').length;
    }
    return this.filterTechnicianTickets(data, userId, 'history').length;
  }

  private loadEndUserTicketsFallback(userId: number): void {
    if (this.isHistoryView()) {
      this.ticketService.getByCreatorHistory(userId).subscribe({
        next: (data) => {
          const list = this.filterEndUserTickets(data, userId, 'history');
          this.tickets.set(list.map((t) => this.toRow(t)));
          this.closedCount.set(list.length);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
      return;
    }

    forkJoin({
      active: this.ticketService.getByCreator(userId),
      closed: this.ticketService.getByCreatorHistory(userId).pipe(catchError(() => of([] as Ticket[]))),
    }).subscribe({
      next: ({ active, closed }) => {
        this.applyActiveList(active, userId);
        this.closedCount.set(this.countClosed(closed, userId));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private loadMyTicketsFallback(userId: number): void {
    forkJoin({
      active: this.ticketService.getAll(),
      closed: this.ticketService.getMyTicketsHistory().pipe(catchError(() => of([] as Ticket[]))),
    }).subscribe({
      next: ({ active, closed }) => {
        this.applyActiveList(active, userId);
        this.closedCount.set(this.countClosed(closed, userId));
        this.loading.set(false);
      },
      error: () => {
        this.ticketService.getAll().subscribe({
          next: (data) => {
            this.applyActiveList(data, userId);
            this.closedCount.set(0);
            this.loading.set(false);
          },
          error: () => this.loading.set(false),
        });
      },
    });
  }

  onRowSelect(row: TicketRow): void {
    const path = ticketDetailPath(row);
    if (!isTicketRouteRef(path[1])) {
      void this.confirmDialog.error('No se puede abrir este ticket: falta el identificador público.');
      return;
    }
    void this.router.navigate(path);
  }

  onEditRow(row: TicketRow): void {
    const ref = ticketApiRef(row);
    if (!isTicketRouteRef(ref)) {
      void this.confirmDialog.error('No se puede editar este ticket: falta el identificador público.');
      return;
    }
    this.ticketModal.openEdit(ref);
  }

  onDeleteRow(row: TicketRow): void {
    if (!this.canDeleteRow(row)) {
      return;
    }
    void this.confirmDialog
      .confirm('Eliminar ticket', `¿Eliminar el ticket «${row.title}»? Esta acción no se puede deshacer.`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        const ref = ticketApiRef(row);
        if (!isTicketRouteRef(ref)) {
          void this.confirmDialog.error(
            'No se puede eliminar este ticket: falta el identificador público.',
          );
          return;
        }
        this.ticketService.delete(ref).subscribe({
          next: () => {
            this.confirmDialog.success('Ticket eliminado');
            this.reload();
          },
          error: (err: unknown) =>
            this.confirmDialog.error(
              getApiErrorMessage(err, 'No se pudo eliminar el ticket'),
            ),
        });
      });
  }

  canEditRow = (row: TicketRow): boolean => {
    if (this.permissionService.hasPermission('Tickets.Edit')) {
      return true;
    }
    const userId = this.resolveUserId();
    return canEndUserEditTicket(row, userId);
  };

  readonly showEditInTable = (): boolean =>
    !this.isHistoryView() &&
    (this.permissionService.hasPermission('Tickets.Edit') || this.sessionService.isEndUser());

  readonly showDeleteInTable = (): boolean =>
    !this.isHistoryView() &&
    (this.permissionService.hasPermission('Tickets.Delete') || this.sessionService.isEndUser());

  canDeleteRow = (row: TicketRow): boolean => {
    const userId = this.resolveUserId();
    return canUserDeleteTicket(
      row,
      userId,
      this.permissionService.hasPermission('Tickets.Delete'),
    );
  };

  private resolveUserId(): number | null {
    return (
      toUserId(this.sessionService.currentUser()?.id) ?? this.tokenService.getUserId()
    );
  }

  /** Tickets creados por el solicitante, según vista activa o histórica. */
  private filterEndUserTickets(
    tickets: Ticket[],
    userId: number,
    mode: TicketListMode = this.listMode(),
  ): Ticket[] {
    const created = tickets.filter((t) => ticketCreatedByUserId(t) === userId);
    if (mode === 'history') {
      return created.filter((t) => this.normalizeStatus(t.status) === TicketStatusCode.Closed);
    }
    return created.filter((t) => this.normalizeStatus(t.status) !== TicketStatusCode.Closed);
  }

  /** Tickets asignados al técnico, según vista activa o histórica. */
  private filterTechnicianTickets(
    tickets: Ticket[],
    userId: number,
    mode: TicketListMode = this.listMode(),
  ): Ticket[] {
    const assigned = tickets.filter((t) => {
      const assignedId = ticketAssignedUserId(t);
      return assignedId != null && assignedId === userId;
    });
    if (mode === 'history') {
      return assigned.filter((t) => this.normalizeStatus(t.status) === TicketStatusCode.Closed);
    }
    return assigned.filter((t) => this.normalizeStatus(t.status) !== TicketStatusCode.Closed);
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

  private toRow(t: Ticket): TicketRow {
    const status = this.normalizeStatus(t.status);
    const taken = isTicketTaken({ ...t, status });
    const assignee = (t.assignedUserName ?? '').trim();
    return {
      ...t,
      status,
      statusLabel: ticketStatusLabelEs(status),
      takenByDisplay: taken && assignee ? assignee : '—',
      createdAtDisplay: formatDateTimeEs(t.createdAt),
    };
  }
}
