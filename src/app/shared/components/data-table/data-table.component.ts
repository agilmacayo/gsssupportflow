import { Component, Input, OnChanges, SimpleChanges, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

export interface TableColumn<T = unknown> {
  field: keyof T & string;
  header: string;
  sortable?: boolean;
  filter?: boolean;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [TableModule, InputTextModule, ButtonModule, MultiSelectModule, FormsModule],
  templateUrl: './data-table.component.html',
})
export class DataTableComponent<T extends object> implements OnChanges {
  @Input() data: T[] = [];
  @Input() columns: TableColumn<T>[] = [];
  @Input() exportFileName = 'export';
  @Input() rows = 10;

  rowSelect = output<T>();

  visibleColumns: TableColumn<T>[] = [];
  selectedColumns: TableColumn<T>[] = [];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['columns']) {
      this.visibleColumns = [...this.columns];
      this.selectedColumns = [...this.columns];
    }
  }

  onColumnToggle(): void {
    this.visibleColumns = this.selectedColumns.length ? this.selectedColumns : [...this.columns];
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

  get globalFilterFields(): string[] {
    return this.visibleColumns.map((c) => c.field);
  }
}
