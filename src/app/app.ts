import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NgxSpinnerComponent } from 'ngx-spinner';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NgxSpinnerComponent],
  template: `
    <router-outlet />
    <ngx-spinner
      type="ball-scale-multiple"
      color="#2563eb"
      [fullScreen]="true"
      [disableAnimation]="false"
      bdColor="rgba(15, 23, 42, 0.35)"
    />
  `,
})
export class App {}
