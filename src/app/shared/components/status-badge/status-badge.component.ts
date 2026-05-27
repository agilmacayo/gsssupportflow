import { Component, Input } from '@angular/core';
import { TicketStatusCode } from '../../../core/models/enums';
import { ticketStatusLabelEs } from '../../utils/display-labels';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="badge badge-pill" [class]="cssClass">{{ label }}</span>`,
  styles: [
    `
      .badge {
        display: inline-block;
        padding: 0.25rem 0.625rem;
        border-radius: 999px;
        font-size: 0.75rem;
        font-weight: 600;
      }
      .open { background: #dbeafe; color: #1d4ed8; }
      .taken { background: #e0e7ff; color: #4338ca; }
      .inprogress { background: #fef3c7; color: #b45309; }
      .pending { background: #fce7f3; color: #be185d; }
      .resolved { background: #d1fae5; color: #047857; }
      .closed { background: #f1f5f9; color: #475569; }
      .default { background: #f1f5f9; color: #475569; }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input() status: TicketStatusCode | string = '';
  @Input() labelOverride = '';

  get label(): string {
    if (this.labelOverride) return this.labelOverride;
    return ticketStatusLabelEs(this.status);
  }

  get cssClass(): string {
    const map: Record<number, string> = {
      [TicketStatusCode.Open]: 'open',
      [TicketStatusCode.Taken]: 'taken',
      [TicketStatusCode.InProgress]: 'inprogress',
      [TicketStatusCode.Pending]: 'pending',
      [TicketStatusCode.Resolved]: 'resolved',
      [TicketStatusCode.Closed]: 'closed',
    };
    return map[this.status as number] ?? 'default';
  }
}
