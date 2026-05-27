import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-role-form',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, RouterLink, PageHeaderComponent],
  templateUrl: './role-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly loading = signal(false);
  readonly isEdit = signal(false);
  private roleId: number | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.roleId = +id;
      this.userService.getRoles().subscribe((roles) => {
        const role = roles.find((r) => r.id === this.roleId);
        if (role) this.form.patchValue(role);
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const dto = this.form.getRawValue();
    const req =
      this.isEdit() && this.roleId
        ? this.userService.updateRole(this.roleId, dto)
        : this.userService.createRole(dto);
    req.subscribe({
      next: (r) => {
        this.loading.set(false);
        this.confirmDialog.success('Rol guardado');
        void this.router.navigate(['/app/roles', r.id, 'permissions']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.confirmDialog.error(err.message || 'Save failed');
      },
    });
  }
}
