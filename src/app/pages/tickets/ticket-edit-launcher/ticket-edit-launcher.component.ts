import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketService } from '../../../core/services/ticket.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { ticketApiRef, ticketDetailPath } from '../../../shared/utils/ticket-route.util';

/** Abre el modal de edición y redirige al detalle (sustituye la página de formulario). */
@Component({
  selector: 'app-ticket-edit-launcher',
  standalone: true,
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketEditLauncherComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ticketService = inject(TicketService);
  private readonly modal = inject(TicketCreateModalService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  ngOnInit(): void {
    const ref = this.route.snapshot.paramMap.get('ticketRef')?.trim() ?? '';
    this.ticketService.getByRef(ref).subscribe({
      next: (ticket) => {
        this.modal.openEdit(ticketApiRef(ticket));
        void this.router.navigate(ticketDetailPath(ticket), { replaceUrl: true });
      },
      error: (err: unknown) => {
        void this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo abrir la edición del ticket'));
        void this.router.navigate(['/app/tickets/my']);
      },
    });
  }
}
