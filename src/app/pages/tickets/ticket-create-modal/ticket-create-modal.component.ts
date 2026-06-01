import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { Ticket } from '../../../core/models/ticket.models';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { ticketDetailPath } from '../../../shared/utils/ticket-route.util';
import { TicketFormComponent } from '../ticket-form/ticket-form.component';

@Component({
  selector: 'app-ticket-create-modal',
  standalone: true,
  imports: [TicketFormComponent],
  templateUrl: './ticket-create-modal.component.html',
  styleUrl: './ticket-create-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketCreateModalComponent {
  readonly modal = inject(TicketCreateModalService);
  private readonly router = inject(Router);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modal.isOpen()) {
      this.modal.close();
    }
  }

  onSaved(ticket: Ticket): void {
    const wasEdit = this.modal.isEditMode();
    this.modal.notifySaved(ticket);
    this.modal.close();
    if (!wasEdit) {
      void this.router.navigate(ticketDetailPath(ticket));
    }
  }
}
