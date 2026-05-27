import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { LucideX } from '@lucide/angular';
import { Ticket } from '../../../core/models/ticket.models';
import { TicketCreateModalService } from '../../../core/services/ticket-create-modal.service';
import { TicketFormComponent } from '../ticket-form/ticket-form.component';

@Component({
  selector: 'app-ticket-create-modal',
  standalone: true,
  imports: [TicketFormComponent, LucideX],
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

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('modal-overlay')) {
      this.modal.close();
    }
  }

  onCreated(ticket: Ticket): void {
    this.modal.close();
    void this.router.navigate(['/app/tickets', ticket.id]);
  }
}
