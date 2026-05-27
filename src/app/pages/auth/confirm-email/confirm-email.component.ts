import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideMail, LucideSend } from '@lucide/angular';
import { AuthService } from '../../../core/auth/auth.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { AuthLayoutComponent } from '../auth-layout/auth-layout.component';

@Component({
  selector: 'app-confirm-email',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AuthLayoutComponent, LucideMail, LucideSend, LucideArrowLeft],
  templateUrl: './confirm-email.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmEmailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  readonly loading = signal(false);
  readonly confirmed = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly resendForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (token) {
      this.confirmWithToken(token);
    }
  }

  confirmWithToken(token: string): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.authService.confirmEmail({ token }).subscribe({
      next: () => {
        this.loading.set(false);
        this.confirmed.set(true);
        this.successMessage.set('Su correo electrónico fue confirmado correctamente.');
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(getApiErrorMessage(err, 'No se pudo confirmar el correo electrónico.'));
      },
    });
  }

  resend(): void {
    if (this.resendForm.invalid) {
      this.resendForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.authService.resendEmailConfirmation(this.resendForm.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        this.successMessage.set('Se envió un nuevo enlace de confirmación a su correo.');
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(getApiErrorMessage(err, 'No se pudo reenviar el correo de confirmación.'));
      },
    });
  }
}
