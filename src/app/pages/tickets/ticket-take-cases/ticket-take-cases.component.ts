import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TicketStatusCode } from '../../../core/models/enums';
import { Ticket } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';
import { formatDateEs } from '../../../shared/utils/display-labels';

type TicketRow = Ticket & { createdAtDisplay: string };

@Component({
  selector: 'app-ticket-take-cases',
  standalone: true,
  imports: [PageHeaderComponent, FormsModule, TableModule, InputTextModule, ButtonModule],
  templateUrl: './ticket-take-cases.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketTakeCasesComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);
  readonly takingId = signal<number | null>(null);
  readonly statusFilter = signal('1');
  readonly priorityFilter = signal('');
  readonly searchFilter = signal('');

  readonly filteredTickets = computed(() => {
    let list = this.tickets();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const search = this.searchFilter().trim().toLowerCase();

    if (status) {
      list = list.filter((t) => String(t.status) === status);
    }
    if (priority) {
      list = list.filter((t) => t.ticketPriorityName === priority);
    }
    if (search) {
      list = list.filter(
        (t) =>
          String(t.id).includes(search) ||
          t.title.toLowerCase().includes(search) ||
          t.createdByUserName?.toLowerCase().includes(search),
      );
    }
    return list;
  });

  readonly priorityOptions = computed(() => {
    const names = new Set(this.tickets().map((t) => t.ticketPriorityName).filter(Boolean));
    return [...names].sort();
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.ticketService.getAll().subscribe({
      next: (data) => {
        const open = data.filter((t) => t.status === TicketStatusCode.Open && !t.assignedUserId);
        this.tickets.set(
          open.map((t) => ({ ...t, createdAtDisplay: formatDateEs(t.createdAt) })),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  clearFilters(): void {
    this.statusFilter.set('1');
    this.priorityFilter.set('');
    this.searchFilter.set('');
  }

  priorityClass(name: string): string {
    const n = name?.toLowerCase() ?? '';
    if (n.includes('alta') || n.includes('high')) return 'badge-high';
    if (n.includes('baja') || n.includes('low')) return 'badge-low';
    return 'badge-medium';
  }

  takeCase(ticket: TicketRow, event: Event): void {
    event.stopPropagation();
    this.takingId.set(ticket.id);
    this.ticketService.takeCase(ticket.id).subscribe({
      next: () => {
        this.takingId.set(null);
        this.confirmDialog.success('Caso tomado correctamente');
        this.reload();
      },
      error: (err: Error) => {
        this.takingId.set(null);
        this.confirmDialog.error(err.message || 'No se pudo tomar el caso');
      },
    });
  }

  openDetail(id: number): void {
    void this.router.navigate(['/app/tickets', id]);
  }
}
