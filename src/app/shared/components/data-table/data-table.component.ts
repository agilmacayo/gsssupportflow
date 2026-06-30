import { Component, Input, OnChanges, SimpleChanges, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { ticketPriorityBadgeClass } from '../../utils/display-labels';

export type TableCellType = 'text' | 'boolean' | 'priority';

export interface TableColumn<T = unknown> {
  field: keyof T & string;
  header: string;
  sortable?: boolean;
  filter?: boolean;
  cellType?: TableCellType;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [TableModule, InputTextModule, ButtonModule],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T extends object> implements OnChanges {
  @Input() data: T[] = [];
  @Input() columns: TableColumn<T>[] = [];
  @Input() exportFileName = 'export';
  @Input() rows = 6;
  @Input() scrollable = true;
  @Input() showActions = false;
  @Input() showViewDetail = false;
  /** Si se indica, el icono de detalle se muestra dentro de esta columna (p. ej. fecha). */
  @Input() viewDetailInField = '';
  /** Columna inmediatamente antes del icono de detalle (se compacta para evitar huecos). */
  @Input() viewDetailAdjacentField = '';
  @Input() viewDetailHeader = '';
  @Input() createLabel = '';
  /** Encabezado de la columna del botón por fila; vacío = sin texto visible. */
  @Input() rowActionHeader = '';
  /** Botón de acción por fila (p. ej. Tomar Caso). */
  @Input() rowActionLabel = '';
  @Input() rowActionLabelFn: ((row: T) => string) | null = null;
  @Input() isRowActionDisabled: ((row: T) => boolean) | null = null;
  @Input() canDelete: ((row: T) => boolean) | null = null;
  @Input() canEdit: ((row: T) => boolean) | null = null;
  @Input() canView: ((row: T) => boolean) | null = null;
  /** Muestra icono ver en columna Acciones. */
  @Input() enableViewAction = false;
  /** Muestra icono editar en columna Acciones. */
  @Input() enableEditAction = true;
  /** Muestra icono eliminar en columna Acciones. */
  @Input() enableDeleteAction = true;
  /** Si es true, al hacer clic en la fila se emite rowSelect. */
  @Input() rowClickable = false;
  /** Resalta filas que cumplan la condición (p. ej. notificación recién abierta). */
  @Input() isRowHighlighted: ((row: T) => boolean) | null = null;
  /** Atributo data-row-key por fila (scroll / identificación). */
  @Input() rowTrackKeyFn: ((row: T) => string) | null = null;

  rowSelect = output<T>();
  viewDetail = output<T>();
  viewItem = output<T>();
  editItem = output<T>();
  deleteItem = output<T>();
  createItem = output<void>();
  rowAction = output<T>();

  visibleColumns: TableColumn<T>[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['columns']) {
      this.visibleColumns = [...this.columns];
    }
  }

  exportExcel(): void {
    const rows = this.data.map((row) => {
      const item: Record<string, unknown> = {};
      this.visibleColumns.forEach((col) => {
        item[col.header] = row[col.field];
      });
      return item;
    });
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([buffer]), `${this.exportFileName}.xlsx`);
  }

  getCellValue(row: T, field: string): unknown {
    return (row as Record<string, unknown>)[field];
  }

  priorityBadgeFor(row: T, field: string): string {
    const value = this.getCellValue(row, field);
    return ticketPriorityBadgeClass(typeof value === 'string' ? value : String(value ?? ''));
  }

  showDelete(row: T): boolean {
    if (!this.enableDeleteAction) {
      return false;
    }
    return this.canDelete ? this.canDelete(row) : true;
  }

  showEdit(row: T): boolean {
    if (!this.enableEditAction) {
      return false;
    }
    return this.canEdit ? this.canEdit(row) : true;
  }

  showView(row: T): boolean {
    if (!this.enableViewAction) {
      return false;
    }
    return this.canView ? this.canView(row) : true;
  }

  hasRowActions(row: T): boolean {
    return this.showEdit(row) || this.showDelete(row) || this.showView(row);
  }

  get globalFilterFields(): string[] {
    return this.visibleColumns.map((c) => c.field);
  }

  get tableStyleClass(): string {
    const classes = ['p-datatable-sm', 'gss-data-table'];
    if (this.hasSeparateViewDetailColumn && this.viewDetailAdjacentField) {
      classes.push('gss-data-table--view-detail');
    }
    return classes.join(' ');
  }

  isViewDetailInColumn(field: string): boolean {
    return this.showViewDetail && !!this.viewDetailInField && this.viewDetailInField === field;
  }

  isAdjacentViewField(field: string): boolean {
    return this.hasSeparateViewDetailColumn && this.viewDetailAdjacentField === field;
  }

  get hasSeparateViewDetailColumn(): boolean {
    return this.showViewDetail && !this.viewDetailInField;
  }

  get hasRowActionColumn(): boolean {
    return !!this.rowActionLabel || !!this.rowActionLabelFn;
  }

  get tableColspan(): number {
    let cols = this.visibleColumns.length;
    if (this.hasSeparateViewDetailColumn) cols += 1;
    if (this.showActions || this.hasRowActionColumn) cols += 1;
    return cols;
  }

  rowActionText(row: T): string {
    if (this.rowActionLabelFn) {
      return this.rowActionLabelFn(row);
    }
    return this.rowActionLabel;
  }

  rowActionDisabled(row: T): boolean {
    return this.isRowActionDisabled ? this.isRowActionDisabled(row) : false;
  }

  onRowClick(row: T): void {
    if (this.rowClickable) {
      this.rowSelect.emit(row);
    }
  }

  rowHighlighted(row: T): boolean {
    return this.isRowHighlighted ? this.isRowHighlighted(row) : false;
  }

  rowTrackKey(row: T): string | null {
    return this.rowTrackKeyFn ? this.rowTrackKeyFn(row) : null;
  }
}
