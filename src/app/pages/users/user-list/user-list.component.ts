import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { UserService } from '../../../core/services/user.service';
import { User } from '../../../core/models/user.models';
import { isProtectedUser } from '../../../shared/utils/protected-user';
import { UserFormComponent } from '../user-form/user-form.component';

type UserRow = User & Record<string, unknown>;

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './user-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<UserRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<UserRow>[] = [
    { field: 'username', header: 'Usuario', sortable: true, filter: true },
    { field: 'firstName', header: 'Nombre', sortable: true, filter: true },
    { field: 'lastName', header: 'Apellido', sortable: true, filter: true },
    { field: 'departmentName', header: 'Departamento', sortable: true, filter: true },
    { field: 'roleName', header: 'Rol', sortable: true },
    { field: 'isActive', header: 'Estado', sortable: true },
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

  openUserModal(id?: number): void {
    const dialogRef = this.dialog.open(UserFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      data: { id },
      panelClass: 'custom-dialog-container',
      autoFocus: false,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.reload();
      }
    });
  }

  editUser(row: UserRow): void {
    this.openUserModal(row.id);
  }

  viewUser(row: UserRow): void {
    this.openUserModal(row.id);
  }

  canEditUser(row: UserRow): boolean {
    return !isProtectedUser(row);
  }

  canViewUser(row: UserRow): boolean {
    return isProtectedUser(row);
  }

  canDeleteUser(row: UserRow): boolean {
    return !isProtectedUser(row);
  }

  deleteUser(row: UserRow): void {
    if (!this.canDeleteUser(row)) {
      return;
    }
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
