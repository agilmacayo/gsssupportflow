import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.models';

type UserRow = User & Record<string, unknown>;

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule, RouterLink, HasPermissionDirective],
  templateUrl: './user-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly items = signal<UserRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<UserRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'username', header: 'Usuario', sortable: true, filter: true },
    { field: 'email', header: 'Correo', sortable: true, filter: true },
    { field: 'roleName', header: 'Rol', sortable: true },
    { field: 'isActive', header: 'Activo', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.userService.getAll().subscribe({
      next: (data) => {
        this.items.set(data as UserRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onRowSelect(row: UserRow): void {
    void this.router.navigate(['/app/users', row.id, 'edit']);
  }

  deleteUser(row: UserRow, event: Event): void {
    event.stopPropagation();
    void this.confirmDialog.confirm('Eliminar usuario', `¿Eliminar a ${row.username}?`).then((ok) => {
      if (!ok) return;
      this.userService.delete(row.id).subscribe({
        next: () => {
          this.confirmDialog.success('Usuario eliminado');
          this.reload();
        },
        error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo eliminar el usuario'),
      });
    });
  }
}
