import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { Role } from '../../../core/models/user.models';
import { UserService } from '../../../core/services/user.service';

type RoleRow = Role & Record<string, unknown>;

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule, RouterLink, HasPermissionDirective],
  templateUrl: './role-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoleListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  readonly items = signal<RoleRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<RoleRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'name', header: 'Name', sortable: true, filter: true },
    { field: 'description', header: 'Description', sortable: true },
  ];

  ngOnInit(): void {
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
}
