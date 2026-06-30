import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideCamera, LucideEye, LucideEyeOff, LucideLock, LucideTrash2 } from '@lucide/angular';
import { AuthService } from '../../../core/auth/auth.service';
import { SessionService } from '../../../core/auth/session.service';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';
import { UserSummary } from '../../../core/models/auth.models';
import { User } from '../../../core/models/user.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { UserAvatarComponent } from '../../../shared/components/user-avatar/user-avatar.component';
import { roleNameLabelEs } from '../../../shared/utils/display-labels';

@Component({
  selector: 'app-my-account-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    PageHeaderComponent,
    UserAvatarComponent,
    LucideLock,
    LucideEye,
    LucideEyeOff,
    LucideCamera,
    LucideTrash2,
  ],
  templateUrl: './my-account-page.component.html',
  styleUrl: './my-account-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyAccountPageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly sessionService = inject(SessionService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(true);
  readonly savingProfile = signal(false);
  readonly savingPassword = signal(false);
  readonly profileAlert = signal('');
  readonly passwordAlert = signal('');
  readonly hideCurrentPassword = signal(true);
  readonly hideNewPassword = signal(true);
  readonly hideConfirmPassword = signal(true);
  readonly profilePhotoUrl = signal<string | undefined>(undefined);
  readonly profilePhotoVersion = signal<number | null>(null);
  readonly uploadingPhoto = signal(false);
  readonly photoAlert = signal('');

  readonly roleLabel = roleNameLabelEs;

  readonly profileForm = this.fb.nonNullable.group({
    username: [{ value: '', disabled: true }],
    email: ['', [Validators.required, Validators.email]],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: [''],
    roleName: [{ value: '', disabled: true }],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });

  ngOnInit(): void {
    this.authService.getMe().subscribe({
      next: (user) => {
        this.applyUserSummary(user);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        const session = this.sessionService.currentUser();
        if (session) {
          this.applyUserSummary(session);
        }
        void this.confirmDialog.error(
          getApiErrorMessage(err, 'No se pudo cargar su perfil. Intente de nuevo.'),
        );
      },
    });
  }

  submitProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.profileAlert.set('Revise los campos del perfil.');
      return;
    }

    const raw = this.profileForm.getRawValue();
    this.profileAlert.set('');
    this.savingProfile.set(true);

    this.userService
      .updateMyProfile({
        email: raw.email.trim(),
        firstName: raw.firstName.trim(),
        lastName: raw.lastName.trim(),
        phone: raw.phone.trim() || undefined,
      })
      .subscribe({
        next: (user) => {
          this.savingProfile.set(false);
          const summary = this.mergeUserIntoSummary(user);
          this.authService.syncSessionUser(summary);
          this.applyUserSummary(summary);
          void this.confirmDialog.success('Perfil actualizado correctamente.');
        },
        error: (err: unknown) => {
          this.savingProfile.set(false);
          this.profileAlert.set(getApiErrorMessage(err, 'No se pudo actualizar el perfil.'));
        },
      });
  }

  submitPassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      this.passwordAlert.set('Complete todos los campos de contraseña.');
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.passwordAlert.set('La nueva contraseña y la confirmación no coinciden.');
      return;
    }

    this.passwordAlert.set('');
    this.savingPassword.set(true);

    this.authService
      .changeMyPassword({ currentPassword, newPassword, confirmPassword })
      .subscribe({
        next: () => {
          this.savingPassword.set(false);
          this.passwordForm.reset();
          void this.confirmDialog.success('Contraseña actualizada correctamente.');
        },
        error: (err: unknown) => {
          this.savingPassword.set(false);
          this.passwordAlert.set(getApiErrorMessage(err, 'No se pudo cambiar la contraseña.'));
        },
      });
  }

  toggleCurrentPassword(): void {
    this.hideCurrentPassword.update((v) => !v);
  }

  toggleNewPassword(): void {
    this.hideNewPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.hideConfirmPassword.update((v) => !v);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    const extension = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
    if (!APP_CONSTANTS.profilePhotoExtensions.includes(extension)) {
      this.photoAlert.set('Formato no permitido. Use PNG, JPG, WEBP o GIF.');
      return;
    }

    const maxBytes = APP_CONSTANTS.maxProfilePhotoSizeMb * 1024 * 1024;
    if (file.size > maxBytes) {
      this.photoAlert.set(`La imagen no puede superar ${APP_CONSTANTS.maxProfilePhotoSizeMb} MB.`);
      return;
    }

    this.photoAlert.set('');
    this.uploadingPhoto.set(true);
    this.userService.uploadMyProfilePhoto(file).subscribe({
      next: (user) => {
        this.uploadingPhoto.set(false);
        const summary = this.mergeUserIntoSummary(user);
        this.authService.syncSessionUser(summary);
        this.applyUserSummary(summary);
        void this.confirmDialog.success('Foto de perfil actualizada correctamente.');
      },
      error: (err: unknown) => {
        this.uploadingPhoto.set(false);
        this.photoAlert.set(getApiErrorMessage(err, 'No se pudo subir la foto de perfil.'));
      },
    });
  }

  async removeProfilePhoto(): Promise<void> {
    if (!this.profilePhotoUrl()) {
      return;
    }

    const ok = await this.confirmDialog.confirm(
      'Quitar foto de perfil',
      '¿Desea eliminar su foto de perfil?',
    );
    if (!ok) {
      return;
    }

    this.photoAlert.set('');
    this.uploadingPhoto.set(true);
    this.userService.deleteMyProfilePhoto().subscribe({
      next: () => {
        this.uploadingPhoto.set(false);
        const previous = this.sessionService.currentUser();
        if (previous) {
          const summary: UserSummary = { ...previous, profilePhotoUrl: undefined };
          this.authService.syncSessionUser(summary);
          this.applyUserSummary(summary);
        }
        void this.confirmDialog.success('Foto de perfil eliminada.');
      },
      error: (err: unknown) => {
        this.uploadingPhoto.set(false);
        this.photoAlert.set(getApiErrorMessage(err, 'No se pudo eliminar la foto de perfil.'));
      },
    });
  }

  displayName(): string {
    const user = this.sessionService.currentUser();
    const first = this.profileForm.controls.firstName.value.trim();
    const last = this.profileForm.controls.lastName.value.trim();
    const fromForm = `${first} ${last}`.trim();
    return fromForm || user?.fullName || user?.username || 'Usuario';
  }

  private applyUserSummary(user: UserSummary): void {
    this.profilePhotoUrl.set(user.profilePhotoUrl);
    this.profilePhotoVersion.set(this.extractPhotoVersion(user.profilePhotoUrl));
    this.profileForm.patchValue({
      username: user.username,
      email: user.email,
      firstName: user.firstName ?? this.splitName(user.fullName).first,
      lastName: user.lastName ?? this.splitName(user.fullName).last,
      phone: user.phone ?? '',
      roleName: roleNameLabelEs(user.roleName),
    });
  }

  private mergeUserIntoSummary(user: User): UserSummary {
    const previous = this.sessionService.currentUser();
    const firstName = user.firstName?.trim() ?? '';
    const lastName = user.lastName?.trim() ?? '';
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName,
      lastName,
      phone: user.phone,
      emailConfirmed: user.emailConfirmed,
      fullName: `${firstName} ${lastName}`.trim() || user.username,
      roleId: user.roleId,
      roleName: user.roleName,
      isMasterAdmin: user.isMasterAdmin,
      permissions: previous?.permissions,
      profilePhotoUrl: this.withPhotoCacheBust(user.profilePhotoUrl),
    };
  }

  private withPhotoCacheBust(url?: string | null): string | undefined {
    if (!url) {
      return undefined;
    }
    const base = url.split('?')[0];
    return `${base}?v=${Date.now()}`;
  }

  private extractPhotoVersion(url?: string | null): number | null {
    if (!url) {
      return null;
    }
    const match = /[?&]v=(\d+)/.exec(url);
    return match ? Number(match[1]) : null;
  }

  private splitName(fullName: string): { first: string; last: string } {
    const parts = fullName.trim().split(/\s+/);
    if (!parts.length) {
      return { first: '', last: '' };
    }
    if (parts.length === 1) {
      return { first: parts[0], last: '' };
    }
    return { first: parts[0], last: parts.slice(1).join(' ') };
  }
}
