import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { TicketStatusCode } from '../../../core/models/enums';
import { Ticket } from '../../../core/models/ticket.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TicketService } from '../../../core/services/ticket.service';
import { formatDateTimeEs, ticketPriorityBadgeClass } from '../../../shared/utils/display-labels';

type TicketRow = Ticket & { createdAtDisplay: string };

@Component({
  selector: 'app-ticket-take-cases',
  standalone: true,
  imports: [PageHeaderComponent, TableModule, InputTextModule],
  templateUrl: './ticket-take-cases.component.html',
  styleUrl: './ticket-take-cases.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketTakeCasesComponent implements OnInit {
  private readonly ticketService = inject(TicketService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly tickets = signal<TicketRow[]>([]);
  readonly loading = signal(true);
  readonly takingId = signal<number | null>(null);
  readonly searchQuery = signal('');

  readonly displayedTickets = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.tickets();
    if (!q) {
      return list;
    }
    return list.filter(
      (t) =>
        String(t.id).includes(q) ||
        `inc-${t.id}`.includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.createdByUserName?.toLowerCase().includes(q) ?? false) ||
        t.ticketPriorityName.toLowerCase().includes(q) ||
        t.createdAtDisplay.toLowerCase().includes(q),
    );
  });

  readonly priorityClass = ticketPriorityBadgeClass;

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.ticketService.getAll().subscribe({
      next: (data) => {
        const open = data.filter((t) => t.status === TicketStatusCode.Open && !t.assignedUserId);
        this.tickets.set(
          open.map((t) => ({ ...t, createdAtDisplay: formatDateTimeEs(t.createdAt) })),
        );
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  takeCase(ticket: TicketRow, event: Event): void {
    event.stopPropagation();
    void this.confirmDialog
      .confirm('Tomar caso', `¿Desea tomar el caso INC-${ticket.id}?`)
      .then((confirmed) => {
        if (!confirmed) {
          return;
        }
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
      });
  }

  openDetail(id: number): void {
    void this.router.navigate(['/app/tickets', id]);
  }
}
