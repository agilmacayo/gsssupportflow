import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `<footer class="app-footer">GRUPO 77 IMPORT, C.A. — GssSupportFlow</footer>`,
  styles: [
    `
      .app-footer {
        padding: 0.75rem 1.5rem;
        text-align: center;
        color: #64748b;
        font-size: 0.75rem;
        border-top: 1px solid #e2e8f0;
        background: #fff;
      }
    `,
  ],
})
export class FooterComponent {}
