import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { LucideCamera, LucideEye, LucideEyeOff, LucideTrash2 } from '@lucide/angular';
import { Observable, of, switchMap } from 'rxjs';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';
import { DepartmentOption, Role } from '../../../core/models/user.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';
import { UserAvatarComponent } from '../../../shared/components/user-avatar/user-avatar.component';
import { isProtectedUser } from '../../../shared/utils/protected-user';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatDialogModule,
    UserAvatarComponent,
    LucideEye,
    LucideEyeOff,
    LucideCamera,
    LucideTrash2,
  ],
  templateUrl: './user-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .dialog-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #e2e8f0;
      background: #fff;
    }
    .header-text h2 {
      margin: 0 0 0.35rem;
      font-size: 1.25rem;
      font-weight: 700;
      color: #0a2d6e;
      text-align: left !important;
    }
    .header-text p {
      margin: 0;
      font-size: 0.875rem;
      color: #64748b;
      line-height: 1.45;
    }
    .close-btn {
      border: none;
      background: #f1f5f9;
      color: #64748b;
      border-radius: 10px;
      padding: 0.4rem;
      cursor: pointer;
      display: flex;
      flex-shrink: 0;
    }
    .close-btn:hover {
      background: #e2e8f0;
      color: #1e293b;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }
    .form-field.full-width {
      grid-column: 1 / -1;
    }
    .form-field label {
      font-size: 0.875rem;
      font-weight: 600;
      color: #1e293b;
    }
    .form-field .req {
      color: #dc2626;
    }
    .form-field input, .form-field select {
      padding: 0.75rem 1rem;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.9375rem;
      font-family: inherit;
    }
    .password-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .password-wrap input {
      width: 100%;
      padding-right: 2.5rem;
    }
    .password-toggle {
      position: absolute;
      right: 0.55rem;
      border: none;
      background: transparent;
      color: #94a3b8;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0.35rem;
      border-radius: 8px;
    }
    .password-toggle:hover {
      color: #0061d5;
      background: rgba(0, 97, 213, 0.06);
    }
    .form-field input:focus, .form-field select:focus {
      outline: none;
      border-color: #0061d5;
      box-shadow: 0 0 0 3px rgba(0, 97, 213, 0.1);
    }
    .form-field input:disabled,
    .form-field select:disabled {
      background: #f8fafc;
      color: #475569;
      cursor: not-allowed;
    }
    .form-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 0.5rem;
      padding-top: 1.25rem;
      border-top: 1px solid #e2e8f0;
    }
    .btn-cancel {
      background: white;
      border: 1px solid #cbd5e1;
      color: #0f172a;
      padding: 0.5rem 1rem;
      border-radius: 6px;
      font-weight: 500;
      font-size: 0.875rem;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-cancel:hover {
      background: #f8fafc;
    }
    .btn-save {
      background: #0061d5;
      border: none;
      color: white;
      padding: 0.5rem 1.25rem;
      border-radius: 6px;
      font-weight: 500;
      font-size: 0.875rem;
      cursor: pointer;
      transition: background 0.2s;
    }
    .btn-save:hover {
      background: #0052b4;
    }
    .btn-save:disabled {
      opacity: 0.7;
      cursor: not-allowed;
    }
    .btn-save {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
    }
    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    .profile-photo-section {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.25rem;
      padding-bottom: 1.25rem;
      border-bottom: 1px solid #e2e8f0;
    }
    .profile-photo-actions {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.45rem;
    }
    .btn-photo {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.45rem 0.85rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #fff;
      color: #0f172a;
      font-size: 0.8125rem;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-photo:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #94a3b8;
    }
    .btn-photo:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
    .btn-photo--danger {
      color: #b91c1c;
      border-color: #fecaca;
      background: #fff5f5;
    }
    .photo-hint {
      font-size: 0.75rem;
      color: #64748b;
    }
  `]
})
export class UserFormComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  readonly dialogRef = inject(MatDialogRef<UserFormComponent>);
  readonly data = inject<{ id?: number }>(MAT_DIALOG_DATA, { optional: true });

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly isProtected = signal(false);
  readonly roles = signal<Role[]>([]);
  readonly departments = signal<DepartmentOption[]>([]);
  readonly validationAlert = signal('');
  readonly photoAlert = signal('');
  readonly showPassword = signal(false);
  readonly profilePhotoUrl = signal<string | undefined>(undefined);
  readonly profilePhotoVersion = signal<number | null>(null);
  readonly pendingPhotoFile = signal<File | null>(null);
  readonly removePhotoPending = signal(false);
  private previewObjectUrl: string | null = null;
  private userId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: [''],
    password: ['', [Validators.minLength(8)]],
    roleId: [0, [Validators.required, Validators.min(1)]],
    departmentId: [0, [Validators.required, Validators.min(1)]],
    isActive: [true],
  });

  ngOnInit(): void {
    this.setupFieldTransforms();
    this.userService.getRoles().subscribe((r) => this.roles.set(r));
    this.userService.getDepartments().subscribe((d) => this.departments.set(d));
    if (this.data?.id) {
      this.isEdit.set(true);
      this.userId = this.data.id;
      this.userService.getById(this.userId).subscribe((u) => {
        this.isProtected.set(isProtectedUser(u));
        this.profilePhotoUrl.set(u.profilePhotoUrl);
        this.profilePhotoVersion.set(this.extractPhotoVersion(u.profilePhotoUrl));
        this.form.patchValue({
          username: u.username,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          phone: u.phone ?? '',
          roleId: u.roleId,
          departmentId: u.departmentId ?? 0,
          isActive: u.isActive,
        });
        this.form.controls.username.disable();
        if (this.isProtected()) {
          this.form.disable();
        }
      });
    }
  }

  ngOnDestroy(): void {
    this.revokePreviewUrl();
  }

  displayName(): string {
    const first = this.form.controls.firstName.value.trim();
    const last = this.form.controls.lastName.value.trim();
    return `${first} ${last}`.trim() || this.form.controls.username.value.trim() || 'Usuario';
  }

  avatarPhotoUrl(): string | undefined {
    if (this.pendingPhotoFile() && this.previewObjectUrl) {
      return this.previewObjectUrl;
    }
    if (this.removePhotoPending()) {
      return undefined;
    }
    return this.profilePhotoUrl();
  }

  hasVisiblePhoto(): boolean {
    return !!this.avatarPhotoUrl();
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
    this.pendingPhotoFile.set(file);
    this.removePhotoPending.set(false);
    this.revokePreviewUrl();
    this.previewObjectUrl = URL.createObjectURL(file);
  }

  removeProfilePhoto(): void {
    this.pendingPhotoFile.set(null);
    this.revokePreviewUrl();
    this.removePhotoPending.set(true);
    this.photoAlert.set('');
  }

  submit(): void {
    if (this.isProtected()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.password.errors?.['minlength']) {
        this.validationAlert.set('La contraseña debe tener al menos 8 caracteres.');
      } else if (this.form.controls.roleId.errors?.['min']) {
        this.validationAlert.set('Debe seleccionar un rol válido.');
      } else if (this.form.controls.departmentId.errors?.['min']) {
        this.validationAlert.set('Debe seleccionar un departamento válido.');
      } else if (this.form.controls.email.errors?.['email']) {
        this.validationAlert.set('Ingrese un correo electrónico válido.');
      } else {
        this.validationAlert.set('Por favor, complete los campos obligatorios.');
      }
      return;
    }

    this.validationAlert.set('');
    this.loading.set(true);

    try {
      this.persistUser$()
        .pipe(switchMap((savedUserId) => this.syncProfilePhoto$(savedUserId)))
        .subscribe({
          next: () => this.onSaved(),
          error: (err: unknown) => this.onError(err),
        });
    } catch (err: unknown) {
      this.onError(err);
    }
  }

  private persistUser$(): Observable<number> {
    if (this.isEdit() && this.userId) {
      const { email, firstName, lastName, phone, roleId, departmentId, isActive } = this.form.getRawValue();
      const selectedDepartmentId = Number(departmentId);
      return this.userService
        .update(this.userId, {
          email: email.toLowerCase(),
          firstName: firstName.toUpperCase(),
          lastName: lastName.toUpperCase(),
          phone,
          roleId: Number(roleId),
          departmentId: selectedDepartmentId,
          isActive,
        })
        .pipe(
          switchMap((updated) => {
            if ((updated.departmentId ?? 0) !== selectedDepartmentId) {
              throw new Error(
                'El departamento no se guardó. Debe publicar la API más reciente para habilitar este campo.',
              );
            }
            return of(this.userId!);
          }),
        );
    }

    const raw = this.form.getRawValue();
    if (!raw.password) {
      throw new Error('La contraseña es obligatoria para un nuevo usuario.');
    }

    const dto = {
      username: raw.username.toLowerCase(),
      email: raw.email.toLowerCase(),
      password: raw.password,
      firstName: raw.firstName.toUpperCase(),
      lastName: raw.lastName.toUpperCase(),
      phone: raw.phone || undefined,
      roleId: Number(raw.roleId),
      departmentId: Number(raw.departmentId),
      isActive: raw.isActive,
    };

    return this.userService.create(dto).pipe(
      switchMap((created) => {
        if ((created.departmentId ?? 0) !== dto.departmentId) {
          throw new Error(
            'El usuario se creó, pero la API no guardó el departamento. Debe publicar la API más reciente.',
          );
        }
        return of(created.id);
      }),
    );
  }

  private syncProfilePhoto$(userId: number): Observable<void> {
    const pendingFile = this.pendingPhotoFile();
    const shouldRemove = this.removePhotoPending() && !!this.profilePhotoUrl();

    if (shouldRemove) {
      return this.userService.deleteUserProfilePhoto(userId).pipe(switchMap(() => of(undefined)));
    }

    if (pendingFile) {
      return this.userService.uploadUserProfilePhoto(userId, pendingFile).pipe(switchMap(() => of(undefined)));
    }

    return of(undefined);
  }

  private onSaved(): void {
    this.loading.set(false);
    this.validationAlert.set('');
    this.confirmDialog.success('Usuario guardado exitosamente.');
    this.dialogRef.close(true);
  }

  private onError(err: unknown): void {
    this.loading.set(false);
    console.error('API Error:', err);
    let msg = 'No se pudo guardar el usuario.';

    if (err instanceof Error && err.message) {
      msg = err.message;
      if (msg.includes('contraseña')) {
        this.validationAlert.set(msg);
        return;
      }
    } else if (err && typeof err === 'object' && 'error' in err) {
      const apiErr = err as { error?: unknown; message?: string };
      if (apiErr.error) {
        if (typeof apiErr.error === 'object' && apiErr.error !== null && 'errors' in apiErr.error) {
          const errors = Object.values((apiErr.error as { errors: Record<string, string[]> }).errors).flat();
          msg = errors.join('\n');
        } else if (typeof apiErr.error === 'string') {
          msg = apiErr.error;
        } else if (typeof apiErr.error === 'object' && apiErr.error !== null && 'message' in apiErr.error) {
          msg = String((apiErr.error as { message: string }).message);
        } else if (typeof apiErr.error === 'object' && apiErr.error !== null && 'title' in apiErr.error) {
          msg = String((apiErr.error as { title: string }).title);
        }
      } else if (apiErr.message) {
        msg = apiErr.message;
      }
    }

    this.confirmDialog.error(msg);
  }

  private setupFieldTransforms(): void {
    this.form.controls.firstName.valueChanges.subscribe((value) => {
      this.validationAlert.set('');
      const next = (value ?? '').toUpperCase();
      if (value !== next) {
        this.form.controls.firstName.setValue(next, { emitEvent: false });
      }
    });

    this.form.controls.lastName.valueChanges.subscribe((value) => {
      this.validationAlert.set('');
      const next = (value ?? '').toUpperCase();
      if (value !== next) {
        this.form.controls.lastName.setValue(next, { emitEvent: false });
      }
    });

    this.form.controls.username.valueChanges.subscribe((value) => {
      this.validationAlert.set('');
      const next = (value ?? '').toLowerCase();
      if (value !== next) {
        this.form.controls.username.setValue(next, { emitEvent: false });
      }
    });

    this.form.controls.email.valueChanges.subscribe((value) => {
      this.validationAlert.set('');
      const next = (value ?? '').toLowerCase();
      if (value !== next) {
        this.form.controls.email.setValue(next, { emitEvent: false });
      }
    });

    this.form.controls.roleId.valueChanges.subscribe(() => this.validationAlert.set(''));
    this.form.controls.departmentId.valueChanges.subscribe(() => this.validationAlert.set(''));
    this.form.controls.password.valueChanges.subscribe(() => this.validationAlert.set(''));
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((value) => !value);
  }

  private extractPhotoVersion(url?: string | null): number | null {
    if (!url) {
      return null;
    }
    const match = /[?&]v=(\d+)/.exec(url);
    return match ? Number(match[1]) : null;
  }

  private revokePreviewUrl(): void {
    if (this.previewObjectUrl) {
      URL.revokeObjectURL(this.previewObjectUrl);
      this.previewObjectUrl = null;
    }
  }
}
