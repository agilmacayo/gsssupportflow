import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Role } from '../../../core/models/user.models';
import { UserService } from '../../../core/services/user.service';
import { RoleFormComponent } from '../role-form/role-form.component';

type RoleRow = Role & Record<string, unknown>;

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './role-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<RoleRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<RoleRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'name', header: 'Name', sortable: true, filter: true },
    { field: 'description', header: 'Description', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.userService.getRoles().subscribe({
      next: (data) => {
        this.items.set(data as RoleRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onRowSelect(row: RoleRow): void {
    void this.router.navigate(['/app/roles', row.id, 'permissions']);
  }

  openRoleModal(id?: number): void {
    const dialogRef = this.dialog.open(RoleFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: { id },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) this.reload();
    });
  }

  neverDelete(): boolean {
    return false;
  }
}
