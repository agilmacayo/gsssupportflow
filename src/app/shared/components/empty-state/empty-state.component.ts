import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty">
      <p class="title">{{ title }}</p>
      @if (message) {
        <p class="message">{{ message }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: [
    `
      .empty {
        text-align: center;
        padding: 3rem 1rem;
        color: #64748b;
      }
      .title {
        font-size: 1.125rem;
        font-weight: 600;
        color: #0f172a;
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input() title = 'No records found';
  @Input() message = '';
}
