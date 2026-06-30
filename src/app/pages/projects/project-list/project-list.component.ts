import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Project } from '../../../core/models/project.models';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { PermissionService } from '../../../core/services/permission.service';
import { ProjectService } from '../../../core/services/project.service';
import { SessionService } from '../../../core/auth/session.service';
import { ProjectFormComponent } from '../project-form/project-form.component';

type ProjectRow = Project & Record<string, unknown>;

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './project-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectListComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly permissionService = inject(PermissionService);
  private readonly sessionService = inject(SessionService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<ProjectRow[]>([]);
  readonly loading = signal(true);

  readonly pageSubtitle = () =>
    this.sessionService.hasTechnicianTicketWorkflow() && !this.sessionService.isLeader()
      ? 'Consulta los proyectos y gestiona las tareas asignadas a usted.'
      : this.sessionService.isLeader()
        ? 'Gestiona proyectos, tareas y el tablero Kanban.'
        : 'Gestiona y organiza todos los proyectos de la empresa.';

  readonly columns: TableColumn<ProjectRow>[] = [
    { field: 'name', header: 'Proyecto', sortable: true, filter: true },
    { field: 'description', header: 'Descripción', sortable: true, filter: true },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.projectService.getAll().subscribe({
      next: (data) => {
        this.items.set(data as ProjectRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openProjectBoard(row: ProjectRow): void {
    void this.router.navigate(['/app/projects', row.id]);
  }

  openProjectModal(id?: number): void {
    if (!id && !this.canCreateProject()) {
      return;
    }
    if (id && !this.canEditProject()) {
      return;
    }
    const dialogRef = this.dialog.open(ProjectFormComponent, {
      width: '600px',
      maxWidth: '90vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      data: { id },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.reload();
      }
    });
  }

  canCreateProject(): boolean {
    return this.permissionService.hasPermission('Projects.Create') || this.sessionService.isMasterAdmin();
  }

  canEditProject(): boolean {
    return this.permissionService.hasPermission('Projects.Create') || this.sessionService.isMasterAdmin();
  }

  canDeleteProject(): boolean {
    return (
      this.permissionService.hasPermission('Projects.Delete') || this.sessionService.isMasterAdmin()
    );
  }

  canViewProject(): boolean {
    return this.permissionService.hasPermission('Projects.View') || this.sessionService.isMasterAdmin();
  }

  async deleteProject(row: ProjectRow): Promise<void> {
    if (!this.canDeleteProject()) {
      return;
    }
    const ok = await this.confirmDialog.confirm(
      'Eliminar proyecto',
      `¿Confirma que desea eliminar el proyecto "${row.name}"? Se eliminarán tareas y columnas asociadas.`,
    );
    if (!ok) {
      return;
    }
    this.projectService.delete(row.id).subscribe({
      next: () => {
        this.confirmDialog.success('Proyecto eliminado');
        this.reload();
      },
      error: (err: Error) => this.confirmDialog.error(err.message || 'No se pudo eliminar el proyecto'),
    });
  }
}
