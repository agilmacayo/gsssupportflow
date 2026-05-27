import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideEye, LucideEyeOff, LucideLock, LucideLogIn, LucideUser } from '@lucide/angular';
import { AuthService } from '../../../core/auth/auth.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { environment } from '../../../../environments/environment';
import { AuthLayoutComponent } from '../auth-layout/auth-layout.component';

const REMEMBER_USERNAME_KEY = 'gss_remember_username';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthLayoutComponent,
    LucideUser,
    LucideLock,
    LucideEye,
    LucideEyeOff,
    LucideLogIn,
  ],
  templateUrl: './login.component.html',
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly hidePassword = signal(true);

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
    rememberMe: [false],
  });

  ngOnInit(): void {
    const remembered = localStorage.getItem(REMEMBER_USERNAME_KEY);
    if (remembered) {
      this.form.patchValue({ username: remembered, rememberMe: true });
    } else if (!environment.production) {
      this.form.patchValue({ username: 'admin', password: 'Admin@2026' });
    }
  }

  togglePassword(): void {
    this.hidePassword.update((value) => !value);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { username, password, rememberMe } = this.form.getRawValue();
    if (rememberMe) {
      localStorage.setItem(REMEMBER_USERNAME_KEY, username);
    } else {
      localStorage.removeItem(REMEMBER_USERNAME_KEY);
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.authService.login({ username, password }).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl('/app/dashboard', { replaceUrl: true });
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(getApiErrorMessage(err, 'Credenciales inválidas.'));
      },
    });
  }
}
