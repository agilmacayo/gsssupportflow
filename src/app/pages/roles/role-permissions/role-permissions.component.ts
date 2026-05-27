import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { AppModule, Role, RolePermissionItem } from '../../../core/models/user.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-role-permissions',
  standalone: true,
  imports: [ReactiveFormsModule, MatCheckboxModule, MatButtonModule, RouterLink, PageHeaderComponent],
  templateUrl: './role-permissions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RolePermissionsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly role = signal<Role | null>(null);
  readonly modules = signal<AppModule[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly selected = signal<Set<string>>(new Set());
  private roleId = 0;

  ngOnInit(): void {
    this.roleId = +this.route.snapshot.paramMap.get('id')!;
    this.userService.getModules().subscribe((m) => this.modules.set(m));
    this.userService.getRoles().subscribe((roles) => {
      const role = roles.find((r) => r.id === this.roleId);
      if (role) this.role.set(role);
    });
    this.userService.getRolePermissions(this.roleId).subscribe({
      next: (perms) => {
        const keys = new Set(perms.map((p) => `${p.moduleId}:${p.actionId}`));
        this.selected.set(keys);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  toggle(moduleId: number, actionId: number, checked: boolean): void {
    const key = `${moduleId}:${actionId}`;
    const next = new Set(this.selected());
    if (checked) next.add(key);
    else next.delete(key);
    this.selected.set(next);
  }

  isChecked(moduleId: number, actionId: number): boolean {
    return this.selected().has(`${moduleId}:${actionId}`);
  }

  save(): void {
    const permissions: RolePermissionItem[] = [...this.selected()].map((key) => {
      const [moduleId, actionId] = key.split(':').map(Number);
      return { moduleId, actionId };
    });
    this.saving.set(true);
    this.userService.setRolePermissions(this.roleId, { permissions }).subscribe({
      next: () => {
        this.saving.set(false);
        this.confirmDialog.success('Permissions saved');
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.confirmDialog.error(err.message || 'Save failed');
      },
    });
  }
}
