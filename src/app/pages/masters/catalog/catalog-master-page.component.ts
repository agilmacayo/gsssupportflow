import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { CatalogItem, CatalogMasterConfig } from '../../../core/models/catalog.models';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { CatalogFormComponent } from './catalog-form.component';

type CatalogRow = CatalogItem & Record<string, unknown>;

@Component({
  selector: 'app-catalog-master-page',
  standalone: true,
  imports: [PageHeaderComponent, DataTableComponent, MatDialogModule],
  templateUrl: './catalog-master-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogMasterPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogService = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly dialog = inject(MatDialog);

  readonly config = this.route.snapshot.data['catalogConfig'] as CatalogMasterConfig;
  readonly items = signal<CatalogRow[]>([]);
  readonly loading = signal(false);
  readonly columns = signal<TableColumn<CatalogRow>[]>([]);

  ngOnInit(): void {
    this.columns.set(this.buildColumns());
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    if (this.config.resource === 'models') {
      forkJoin({
        models: this.catalogService.getAll('models'),
        brands: this.catalogService.getAll('brands'),
      }).subscribe({
        next: ({ models, brands }) => {
          const brandMap = new Map(brands.map((b) => [b.id, b.name]));
          this.items.set(
            models
              .map((m) => ({
                ...m,
                brandName: brandMap.get(m.brandId ?? 0) ?? '—',
              }))
              .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })) as CatalogRow[],
          );
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.confirmDialog.error(getApiErrorMessage(err, 'No se pudieron cargar los registros'));
        },
      });
      return;
    }

    this.catalogService.getAll(this.config.resource).subscribe({
      next: (data) => {
        this.items.set(
          data.sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' })) as CatalogRow[],
        );
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.confirmDialog.error(getApiErrorMessage(err, 'No se pudieron cargar los registros'));
      },
    });
  }

  openCreateModal(): void {
    this.openFormModal();
  }

  openEditModal(item: CatalogRow): void {
    this.openFormModal(item);
  }

  delete(item: CatalogRow): void {
    void this.confirmDialog
      .confirm('Eliminar registro', `¿Eliminar «${item.name}»?`)
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.catalogService.delete(this.config.resource, item.id).subscribe({
          next: () => {
            this.confirmDialog.success('Registro eliminado');
            this.reload();
          },
          error: (err: unknown) =>
            this.confirmDialog.error(getApiErrorMessage(err, 'No se pudo eliminar el registro')),
        });
      });
  }

  canEdit = (_item: CatalogRow): boolean => true;
  canDelete = (_item: CatalogRow): boolean => true;

  private openFormModal(item?: CatalogRow): void {
    const ref = this.dialog.open(CatalogFormComponent, {
      width: '520px',
      maxWidth: '90vw',
      autoFocus: false,
      panelClass: 'custom-dialog-container',
      data: { resource: this.config.resource, item: item ?? null },
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.reload();
      }
    });
  }

  private buildColumns(): TableColumn<CatalogRow>[] {
    if (this.config.resource === 'models') {
      return [
        { field: 'name', header: 'Modelo', sortable: true, filter: true },
        { field: 'brandName', header: 'Marca', sortable: true, filter: true },
      ];
    }
    if (this.config.resource === 'colors') {
      return [
        { field: 'name', header: 'Color', sortable: true, filter: true },
        { field: 'hexCode', header: 'Hex', sortable: true, filter: true },
      ];
    }
    return [{ field: 'name', header: 'Marca', sortable: true, filter: true }];
  }
}
