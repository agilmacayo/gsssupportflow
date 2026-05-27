import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { SessionService } from '../../../core/auth/session.service';
import { TicketStatusCode } from '../../../core/models/enums';
import { Ticket } from '../../../core/models/ticket.models';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketService } from '../../../core/services/ticket.service';
import { formatDateEs, ticketStatusLabelEs } from '../../../shared/utils/display-labels';

Chart.register(...registerables);

type TicketRow = Ticket & {
  statusLabel: string;
  createdAtDisplay: string;
};

const STATUS_CHART_COLORS: Record<number, string> = {
  [TicketStatusCode.Open]: '#2563eb',
  [TicketStatusCode.Taken]: '#6366f1',
  [TicketStatusCode.InProgress]: '#f59e0b',
  [TicketStatusCode.Pending]: '#8b5cf6',
  [TicketStatusCode.Resolved]: '#10b981',
  [TicketStatusCode.Closed]: '#64748b',
};

@Component({
  selector: 'app-ticket-my',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, RouterLink, FormsModule, HasPermissionDirective],
  templateUrl: './ticket-my.component.html',
  styleUrl: './ticket-my.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketMyComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly ticketService = inject(TicketService);
  private readonly sessionService = inject(SessionService);
  private readonly router = inject(Router);
  readonly ticketModal = inject(TicketCreateModalService);

  private readonly statusChartRef = viewChild<ElementRef<HTMLCanvasElement>>('statusChart');
  private readonly monthChartRef = viewChild<ElementRef<HTMLCanvasElement>>('monthChart');
  private statusChart?: Chart;
  private monthChart?: Chart;
  private chartsBuilt = false;

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);
  readonly statusFilter = signal<string>('');
  readonly priorityFilter = signal<string>('');
  readonly searchFilter = signal('');

  readonly columns: TableColumn<TicketRow>[] = [
    { field: 'id', header: 'ID Ticket', sortable: true },
    { field: 'title', header: 'Título', sortable: true, filter: true },
    { field: 'ticketTypeName', header: 'Categoría', sortable: true },
    { field: 'ticketPriorityName', header: 'Prioridad', sortable: true },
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

  readonly statusLegend = computed(() => {
    const list = this.tickets();
    const total = list.length || 1;
    const statuses = [
      TicketStatusCode.Open,
      TicketStatusCode.InProgress,
      TicketStatusCode.Pending,
      TicketStatusCode.Resolved,
      TicketStatusCode.Closed,
    ];
    return statuses
      .map((s) => {
        const count = list.filter((t) => t.status === s).length;
        return {
          label: ticketStatusLabelEs(s),
          count,
          pct: Math.round((count / total) * 100),
          color: STATUS_CHART_COLORS[s],
        };
      })
      .filter((x) => x.count > 0);
  });

  readonly filteredTickets = computed(() => {
    let list = this.tickets();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const search = this.searchFilter().trim().toLowerCase();

    if (status) list = list.filter((t) => String(t.status) === status);
    if (priority) list = list.filter((t) => t.ticketPriorityName === priority);
    if (search) {
      list = list.filter(
        (t) =>
          String(t.id).includes(search) ||
          t.title.toLowerCase().includes(search) ||
          t.ticketTypeName?.toLowerCase().includes(search),
      );
    }
    return list;
  });

  readonly priorityOptions = computed(() => {
    const names = new Set(this.tickets().map((t) => t.ticketPriorityName).filter(Boolean));
    return [...names].sort();
  });

  ngOnInit(): void {
    const userId = this.sessionService.currentUser()?.id;
    this.ticketService.getAll().subscribe({
      next: (data) => {
        const mine = data.filter(
          (t) => t.createdByUserId === userId || t.assignedUserId === userId,
        );
        this.tickets.set(mine.map((t) => this.toRow(t)));
        this.loading.set(false);
        setTimeout(() => this.buildCharts(), 0);
      },
      error: () => this.loading.set(false),
    });
  }

  ngAfterViewInit(): void {
    if (!this.loading() && this.tickets().length) {
      this.buildCharts();
    }
  }

  ngOnDestroy(): void {
    this.statusChart?.destroy();
    this.monthChart?.destroy();
  }

  clearFilters(): void {
    this.statusFilter.set('');
    this.priorityFilter.set('');
    this.searchFilter.set('');
  }

  onRowSelect(row: TicketRow): void {
    void this.router.navigate(['/app/tickets', row.id]);
  }

  private toRow(t: Ticket): TicketRow {
    return {
      ...t,
      statusLabel: ticketStatusLabelEs(t.status),
      createdAtDisplay: formatDateEs(t.createdAt),
    };
  }

  private buildCharts(): void {
    if (this.chartsBuilt || this.loading()) return;
    const list = this.tickets();
    if (!list.length) return;

    const statusCanvas = this.statusChartRef()?.nativeElement;
    const monthCanvas = this.monthChartRef()?.nativeElement;
    if (!statusCanvas || !monthCanvas) return;

    this.statusChart?.destroy();
    this.monthChart?.destroy();

    const statusCounts = new Map<number, number>();
    for (const t of list) {
      statusCounts.set(t.status, (statusCounts.get(t.status) ?? 0) + 1);
    }
    const statusLabels: string[] = [];
    const statusData: number[] = [];
    const statusColors: string[] = [];
    statusCounts.forEach((count, status) => {
      statusLabels.push(ticketStatusLabelEs(status));
      statusData.push(count);
      statusColors.push(STATUS_CHART_COLORS[status] ?? '#94a3b8');
    });

    const monthMap = new Map<string, number>();
    const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    for (const t of list) {
      const d = new Date(t.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      monthMap.set(key, (monthMap.get(key) ?? 0) + 1);
    }
    const sortedMonths = [...monthMap.keys()].sort();
    const last6 = sortedMonths.slice(-6);
    const monthLabels = last6.map((k) => {
      const [, m] = k.split('-').map(Number);
      return monthNames[m] ?? k;
    });
    const monthData = last6.map((k) => monthMap.get(k) ?? 0);

    const doughnutConfig: ChartConfiguration<'doughnut'> = {
      type: 'doughnut',
      data: {
        labels: statusLabels,
        datasets: [{ data: statusData, backgroundColor: statusColors, borderWidth: 0 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        cutout: '68%',
      },
    };

    const lineConfig: ChartConfiguration<'line'> = {
      type: 'line',
      data: {
        labels: monthLabels.length ? monthLabels : ['—'],
        datasets: [
          {
            label: 'Tickets',
            data: monthData.length ? monthData : [0],
            borderColor: '#0061d5',
            backgroundColor: 'rgba(0, 97, 213, 0.1)',
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#0061d5',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 } },
          x: { grid: { display: false } },
        },
      },
    };

    this.statusChart = new Chart(statusCanvas, doughnutConfig);
    this.monthChart = new Chart(monthCanvas, lineConfig);
    this.chartsBuilt = true;
  }
}
