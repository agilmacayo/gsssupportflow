import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Project } from '../../../core/models/project.models';
import { ProjectService } from '../../../core/services/project.service';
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
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  readonly items = signal<ProjectRow[]>([]);
  readonly loading = signal(true);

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
    const dialogRef = this.dialog.open(ProjectFormComponent, {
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

  canEditProject(): boolean {
    return false;
  }

  canViewProject(): boolean {
    return true;
  }
}
