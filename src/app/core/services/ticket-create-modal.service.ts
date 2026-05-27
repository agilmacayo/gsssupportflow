import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class TicketCreateModalService {
  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
    document.body.classList.add('modal-open');
  }

  close(): void {
    this.isOpen.set(false);
    document.body.classList.remove('modal-open');
  }
}
