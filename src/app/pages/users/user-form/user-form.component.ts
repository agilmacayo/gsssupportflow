import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Role } from '../../../core/models/user.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';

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
    RouterLink,
    PageHeaderComponent,
  ],
  templateUrl: './user-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly roles = signal<Role[]>([]);
  private userId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: [''],
    password: [''],
    roleId: [0, Validators.required],
    isActive: [true],
  });

  ngOnInit(): void {
    this.userService.getRoles().subscribe((r) => this.roles.set(r));
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.userId = +id;
      this.userService.getById(this.userId).subscribe((u) =>
        this.form.patchValue({
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          phone: u.phone ?? '',
          roleId: u.roleId,
          isActive: u.isActive,
        }),
      );
      this.form.controls.username.disable();
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    if (this.isEdit() && this.userId) {
      const { email, firstName, lastName, phone, roleId, isActive } = this.form.getRawValue();
      this.userService.update(this.userId, { email, firstName, lastName, phone, roleId, isActive }).subscribe({
        next: () => this.onSaved(),
        error: (err: Error) => this.onError(err),
      });
    } else {
      const dto = this.form.getRawValue();
      if (!dto.password) {
        this.confirmDialog.error('La contraseña es obligatoria');
        this.loading.set(false);
        return;
      }
      this.userService.create(dto).subscribe({
        next: () => this.onSaved(),
        error: (err: Error) => this.onError(err),
      });
    }
  }

  private onSaved(): void {
    this.loading.set(false);
    this.confirmDialog.success('Usuario guardado');
    void this.router.navigate(['/app/users']);
  }

  private onError(err: Error): void {
    this.loading.set(false);
    this.confirmDialog.error(err.message || 'No se pudo guardar el usuario');
  }
}
