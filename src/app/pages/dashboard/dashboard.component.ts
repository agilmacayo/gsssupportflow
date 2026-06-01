import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { DashboardService } from '../../core/services/dashboard.service';
import {
  InventoryDashboard,
  ProjectDashboard,
  TicketDashboard,
} from '../../core/models/dashboard.models';
import { ticketPriorityKeyLabelEs, ticketStatusKeyLabelEs } from '../../shared/utils/display-labels';

Chart.register(...registerables);

interface KpiCard {
  label: string;
  value: number;
  color: string;
  link?: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [PageHeaderComponent, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnDestroy {
  private readonly dashboardService = inject(DashboardService);

  readonly tickets = signal<TicketDashboard | null>(null);
  private readonly chartTickets = signal<TicketDashboard | null>(null);
  readonly inventory = signal<InventoryDashboard | null>(null);
  readonly projects = signal<ProjectDashboard | null>(null);
  readonly loading = signal(true);

  readonly kpiCards = computed(() => {
    const t = this.tickets();
    const inv = this.inventory();
    return [
      {
        label: 'Tickets Abiertos',
        value: this.sumStatus(t, ['Open', 'Taken']),
        color: '#2563eb',
        link: '/app/tickets',
      },
      {
        label: 'Tickets Resueltos',
        value: this.sumStatus(t, ['Resolved', 'Closed']),
        color: '#10b981',
        link: '/app/tickets',
      },
      {
        label: 'Total de tickets',
        value: t?.totalTickets ?? 0,
        color: '#8b5cf6',
        link: '/app/tickets/my',
      },
      {
        label: 'Proyectos Activos',
        value: this.projects()?.totalProjects ?? 0,
        color: '#f59e0b',
        link: '/app/projects',
      },
      {
        label: 'Consumibles Bajo Stock',
        value: inv?.lowStockCount ?? 0,
        color: '#06b6d4',
        link: '/app/inventory',
      },
    ] satisfies KpiCard[];
  });

  private readonly statusCanvas = viewChild<ElementRef<HTMLCanvasElement>>('statusChart');
  private readonly priorityCanvas = viewChild<ElementRef<HTMLCanvasElement>>('priorityChart');
  private charts: Chart[] = [];

  constructor() {
    effect(() => {
      const data = this.chartTickets();
      const statusEl = this.statusCanvas();
      const priorityEl = this.priorityCanvas();
      if (!data || !statusEl || !priorityEl || this.loading()) {
        return;
      }
      this.renderTicketCharts(data);
    });

    this.load();
  }

  ngOnDestroy(): void {
    this.charts.forEach((c) => c.destroy());
    this.charts = [];
  }

  private sumStatus(data: TicketDashboard | null, keys: string[]): number {
    if (!data?.byStatus) {
      return 0;
    }
    return keys.reduce((acc, key) => acc + (data.byStatus[key] ?? 0), 0);
  }

  private load(): void {
    this.loading.set(true);
    this.dashboardService.getTickets().subscribe({
      next: (data) => {
        this.tickets.set(data);
        this.loading.set(false);
        this.chartTickets.set(data);
      },
      error: () => this.loading.set(false),
    });
    this.dashboardService.getInventory().subscribe((data) => this.inventory.set(data));
    this.dashboardService.getProjects().subscribe((data) => this.projects.set(data));
  }

  private renderTicketCharts(data: TicketDashboard): void {
    const statusEl = this.statusCanvas()?.nativeElement;
    const priorityEl = this.priorityCanvas()?.nativeElement;
    if (!statusEl || !priorityEl) {
      return;
    }

    this.charts.forEach((c) => c.destroy());
    this.charts = [];

    const statusLabels = Object.keys(data.byStatus).map(ticketStatusKeyLabelEs);
    const statusCfg: ChartConfiguration = {
      type: 'doughnut',
      data: {
        labels: statusLabels,
        datasets: [
          {
            data: Object.values(data.byStatus),
            backgroundColor: ['#2563eb', '#f59e0b', '#8b5cf6', '#ec4899', '#10b981', '#64748b'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } } },
      },
    };

    const priorityCfg: ChartConfiguration = {
      type: 'bar',
      data: {
        labels: Object.keys(data.byPriority).map(ticketPriorityKeyLabelEs),
        datasets: [
          {
            label: 'Tickets',
            data: Object.values(data.byPriority),
            backgroundColor: ['#ef4444', '#f59e0b', '#2563eb'],
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
          x: { grid: { display: false } },
        },
      },
    };

    this.charts.push(new Chart(statusEl, statusCfg), new Chart(priorityEl, priorityCfg));
  }
}
