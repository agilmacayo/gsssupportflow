import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin } from 'rxjs';
import { DateInputComponent } from '../../../shared/components/date-input/date-input.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TicketStatusCode } from '../../../core/models/enums';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketManagementReport, TicketManagementReportRow } from '../../../core/models/ticket.models';
import { DepartmentOption, User } from '../../../core/models/user.models';
import { TicketService } from '../../../core/services/ticket.service';
import { UserService } from '../../../core/services/user.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { formatDateEs, ticketStatusLabelEs, ticketStatusOptions } from '../../../shared/utils/display-labels';

type ReportRowView = TicketManagementReportRow & {
  statusLabel: string;
  createdAtLabel: string;
  closedAtLabel: string;
};

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    PageHeaderComponent,
    DateInputComponent,
    DataTableComponent,
  ],
  templateUrl: './reports-page.component.html',
  styleUrl: './reports-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly ticketService = inject(TicketService);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly technicians = signal<User[]>([]);
  readonly departments = signal<DepartmentOption[]>([]);
  readonly report = signal<TicketManagementReport | null>(null);
  readonly rows = signal<ReportRowView[]>([]);
  readonly statusOptions = ticketStatusOptions();
  readonly columns: TableColumn<ReportRowView>[] = [
    { field: 'title', header: 'Ticket', sortable: true, filter: true },
    { field: 'assignedUserName', header: 'Técnico', sortable: true, filter: true },
    { field: 'departmentName', header: 'Departamento', sortable: true, filter: true },
    { field: 'statusLabel', header: 'Estado', sortable: true, filter: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true, filter: true },
    { field: 'createdAtLabel', header: 'Creado', sortable: true },
    { field: 'closedAtLabel', header: 'Cerrado', sortable: true },
  ];

  readonly form = this.fb.nonNullable.group({
    assignedUserId: [''],
    departmentId: [''],
    status: [''],
    from: [''],
    to: [''],
  });

  readonly summary = computed(() => {
    const current = this.report();
    return {
      total: current?.totalTickets ?? 0,
      closed: current?.closedTickets ?? 0,
      open: current?.openTickets ?? 0,
      pending: current?.pendingTickets ?? 0,
    };
  });
  readonly kpiCards = computed(() => {
    const s = this.summary();
    return [
      { label: 'Total', value: s.total, color: '#2563eb' },
      { label: 'Cerrados', value: s.closed, color: '#16a34a' },
      { label: 'Abiertos', value: s.open, color: '#0ea5e9' },
      { label: 'En espera', value: s.pending, color: '#8b5cf6' },
    ];
  });

  ngOnInit(): void {
    this.applyCurrentMonthRange();
    this.loadFiltersAndReport();
  }

  loadFiltersAndReport(): void {
    this.loading.set(true);
    forkJoin({
      users: this.userService.getAll(),
      departments: this.userService.getDepartments(),
    }).subscribe({
      next: ({ users, departments }) => {
        this.technicians.set(
          users.filter((u) => {
            const role = (u.roleName ?? '').toLowerCase();
            return role.includes('tecnico') || role.includes('técnico') || role.includes('technician');
          }),
        );
        this.departments.set(departments);
        this.search();
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.confirmDialog.error(
          getApiErrorMessage(err, 'No se pudieron cargar los filtros del reporte.'),
        );
      },
    });
  }

  search(): void {
    const values = this.form.getRawValue();
    const assignedUserId = values.assignedUserId ? Number(values.assignedUserId) : undefined;
    const departmentId = values.departmentId ? Number(values.departmentId) : undefined;
    const status = values.status ? Number(values.status) : undefined;
    const from = this.normalizeIsoDate(values.from);
    const to = this.normalizeIsoDate(values.to);

    if ((values.from && !from) || (values.to && !to)) {
      this.confirmDialog.error('Verifique el rango de fechas. Use formato de fecha válido.');
      return;
    }

    if (from && to && from > to) {
      this.confirmDialog.error('La fecha "Desde" no puede ser mayor que "Hasta".');
      return;
    }

    this.loading.set(true);
    this.ticketService
      .getManagementReport({
        assignedUserId,
        departmentId,
        status: status as TicketStatusCode | undefined,
        from,
        to,
      })
      .subscribe({
        next: (report) => {
          this.report.set(report);
          this.rows.set(
            report.items.map((item) => ({
              ...item,
              statusLabel: ticketStatusLabelEs(item.status),
              createdAtLabel: formatDateEs(item.createdAt),
              closedAtLabel: formatDateEs(item.closedAt),
            })),
          );
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.confirmDialog.error(
            getApiErrorMessage(err, 'No se pudo generar el reporte de gestión de tickets.'),
          );
        },
      });
  }

  clearFilters(): void {
    const { from, to } = this.getCurrentMonthRange();
    this.form.setValue({
      assignedUserId: '',
      departmentId: '',
      status: '',
      from,
      to,
    });
    this.search();
  }

  private applyCurrentMonthRange(): void {
    const { from, to } = this.getCurrentMonthRange();
    this.form.patchValue({ from, to });
  }

  private getCurrentMonthRange(): { from: string; to: string } {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    return {
      from: this.toIsoDate(firstDay),
      to: this.toIsoDate(lastDay),
    };
  }

  private toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private normalizeIsoDate(value: string): string | undefined {
    const raw = (value ?? '').trim();
    if (!raw) {
      return undefined;
    }
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (!m) {
      return undefined;
    }
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return undefined;
    }
    return raw;
  }

  exportName(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `reporte-gestion-tickets-${y}${m}${d}`;
  }
}
