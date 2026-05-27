import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { HasPermissionDirective } from '../../../shared/directives/has-permission.directive';
import { Project } from '../../../core/models/project.models';
import { ProjectService } from '../../../core/services/project.service';

type ProjectRow = Project & Record<string, unknown>;

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatButtonModule, RouterLink, HasPermissionDirective],
  templateUrl: './project-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectListComponent implements OnInit {
  private readonly projectService = inject(ProjectService);
  private readonly router = inject(Router);

  readonly items = signal<ProjectRow[]>([]);
  readonly loading = signal(true);

  readonly columns: TableColumn<ProjectRow>[] = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'name', header: 'Name', sortable: true, filter: true },
    { field: 'startDate', header: 'Start', sortable: true },
    { field: 'endDate', header: 'End', sortable: true },
  ];

  ngOnInit(): void {
    this.projectService.getAll().subscribe({
      next: (data) => {
        this.items.set(data as ProjectRow[]);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  onRowSelect(row: ProjectRow): void {
    void this.router.navigate(['/app/projects', row.id]);
  }
}
