import { ChangeDetectionStrategy, Component, Input, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './auth-layout.component.html',
  styleUrl: './auth-layout.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayoutComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Input() showHero = true;
  @Input() backLink = '/login';
  @Input() backLabel = 'Volver al inicio de sesión';

  readonly currentYear = new Date().getFullYear();
}
