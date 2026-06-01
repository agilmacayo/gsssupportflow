import { Injectable, computed, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { Ticket } from '../models/ticket.models';

export type TicketModalMode = 'create' | 'edit';

@Injectable({ providedIn: 'root' })
export class TicketCreateModalService {
  readonly isOpen = signal(false);
  readonly mode = signal<TicketModalMode>('create');
  readonly editTicketRef = signal<string | null>(null);

  readonly isEditMode = computed(() => this.mode() === 'edit');

  private readonly savedSubject = new Subject<Ticket>();
  /** Emite cuando se crea o actualiza un ticket desde el modal. */
  readonly ticketSaved$ = this.savedSubject.asObservable();

  open(): void {
    this.mode.set('create');
    this.editTicketRef.set(null);
    this.isOpen.set(true);
    document.body.classList.add('modal-open');
  }

  openEdit(ticketRef: string): void {
    const ref = ticketRef?.trim();
    if (!ref) {
      return;
    }
    this.mode.set('edit');
    this.editTicketRef.set(ref);
    this.isOpen.set(true);
    document.body.classList.add('modal-open');
  }

  close(): void {
    this.isOpen.set(false);
    this.mode.set('create');
    this.editTicketRef.set(null);
    document.body.classList.remove('modal-open');
  }

  notifySaved(ticket: Ticket): void {
    this.savedSubject.next(ticket);
  }
}
