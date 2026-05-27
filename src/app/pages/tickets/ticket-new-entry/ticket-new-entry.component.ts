import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';

/** Abre el modal de nuevo ticket y redirige a Mis Tickets (sustituye redirectTo + guard). */
@Component({
  selector: 'app-ticket-new-entry',
  standalone: true,
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketNewEntryComponent implements OnInit {
  private readonly modal = inject(TicketCreateModalService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.modal.open();
    void this.router.navigate(['/app/tickets/my'], { replaceUrl: true });
  }
}
