import { Component, Input, OnInit, forwardRef, inject, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { CatalogItem, CatalogResource } from '../../../core/models/catalog.models';
import { CatalogService } from '../../../core/services/catalog.service';

@Component({
  selector: 'app-catalog-select',
  standalone: true,
  imports: [SelectModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CatalogSelectComponent),
      multi: true,
    },
  ],
  template: `
    <p-select
      [options]="items()"
      optionLabel="name"
      optionValue="id"
      [placeholder]="placeholder"
      [(ngModel)]="value"
      (ngModelChange)="onChange($event)"
      [disabled]="disabled"
      class="w-full"
    />
  `,
})
export class CatalogSelectComponent implements ControlValueAccessor, OnInit {
  private readonly catalogService = inject(CatalogService);

  @Input({ required: true }) resource!: CatalogResource;
  @Input() placeholder = 'Seleccionar...';

  items = signal<CatalogItem[]>([]);
  value: number | null = null;
  disabled = false;

  private onChangeFn: (v: number | null) => void = () => undefined;
  private onTouchedFn: () => void = () => undefined;

  ngOnInit(): void {
    this.catalogService.getAll(this.resource).subscribe((data) => this.items.set(data));
  }

  writeValue(value: number | null): void {
    this.value = value;
  }

  registerOnChange(fn: (v: number | null) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  onChange(value: number | null): void {
    this.value = value;
    this.onChangeFn(value);
    this.onTouchedFn();
  }
}
