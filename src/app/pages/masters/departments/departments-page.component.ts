import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { forkJoin } from 'rxjs';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { DepartmentOption } from '../../../core/models/user.models';
import { UserService } from '../../../core/services/user.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { DepartmentFormComponent } from './department-form.component';

@Component({
  selector: 'app-departments-page',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './departments-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentsPageComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<DepartmentOption[]>([]);
  readonly loading = signal(false);
  readonly columns: TableColumn<DepartmentOption>[] = [
    { field: 'name', header: 'Departamento', sortable: true, filter: true },
    { field: 'description', header: 'Descripción', sortable: true, filter: true },
    { field: 'usersCount', header: 'Usuarios asociados', sortable: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    forkJoin({
      departments: this.userService.getDepartments(),
      users: this.userService.getAll(),
    }).subscribe({
      next: ({ departments, users }) => {
        const countByDepartment = new Map<number, number>();
        for (const user of users) {
          const departmentId = user.departmentId;
          if (departmentId == null) {
            continue;
          }
          countByDepartment.set(departmentId, (countByDepartment.get(departmentId) ?? 0) + 1);
        }
        const enriched = departments.map((d) => ({
          ...d,
          usersCount: d.usersCount ?? countByDepartment.get(d.id) ?? 0,
        }));
        this.items.set(
          enriched.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })),
        );
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.confirmDialog.error(getApiErrorMessage(err, 'No se pudieron cargar los departamentos.'));
      },
    });
  }

  openCreateModal(): void {
    this.openFormModal();
  }

  openEditModal(item: DepartmentOption): void {
    this.openFormModal(item);
  }

  private openFormModal(item?: DepartmentOption): void {
    const ref = this.dialog.open(DepartmentFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      autoFocus: false,
      panelClass: 'custom-dialog-container',
      data: item ?? null,
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.reload();
      }
    });
  }

  delete(item: DepartmentOption): void {
    const associated = item.usersCount ?? 0;
    if (associated > 0) {
      this.confirmDialog.error(
        `No se puede eliminar «${item.name}» porque tiene ${associated} usuario(s) asociado(s).`,
      );
      return;
    }
    void this.confirmDialog
      .confirm('Eliminar departamento', `¿Eliminar «${item.name}»?`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.userService.deleteDepartment(item.id).subscribe({
          next: () => {
            this.confirmDialog.success('Departamento eliminado');
            this.reload();
          },
          error: (err: unknown) => {
            const msg = getApiErrorMessage(
              err,
              'No se pudo eliminar el departamento.',
            );
            if (msg.toLowerCase().includes('usuarios asociados')) {
              this.reload();
            }
            this.confirmDialog.error(msg);
          },
        });
      });
  }

  canDeleteDepartment = (item: DepartmentOption): boolean => (item.usersCount ?? 0) === 0;
  canEditDepartment = (_item: DepartmentOption): boolean => true;
}
