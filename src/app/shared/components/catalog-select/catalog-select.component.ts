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
      (ngModelChange)="onSelect($event)"
      (onBlur)="onTouchedFn()"
      [disabled]="disabled"
      [loading]="loading()"
      class="w-full"
    />
  `,
})
export class CatalogSelectComponent implements ControlValueAccessor, OnInit {
  private readonly catalogService = inject(CatalogService);

  @Input({ required: true }) resource!: CatalogResource;
  @Input() placeholder = 'Seleccionar...';
  /** Selecciona el primer ítem si el valor actual no es válido (p. ej. 0). */
  @Input() autoSelectFirst = false;

  readonly items = signal<CatalogItem[]>([]);
  readonly loading = signal(true);

  value: number | null = null;
  disabled = false;

  private onChangeFn: (v: number | null) => void = () => undefined;
  onTouchedFn: () => void = () => undefined;

  ngOnInit(): void {
    this.catalogService.getAll(this.resource).subscribe({
      next: (data) => {
        this.items.set(data);
        this.loading.set(false);
        if (this.autoSelectFirst && data.length && !this.isValidId(this.value)) {
          this.applyValue(data[0].id);
        }
      },
      error: () => this.loading.set(false),
    });
  }

  writeValue(value: number | null | undefined): void {
    this.value = this.isValidId(value) ? value! : null;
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

  onSelect(value: number | null): void {
    this.applyValue(this.isValidId(value) ? value! : null);
  }

  private applyValue(value: number | null): void {
    this.value = value;
    this.onChangeFn(value);
    this.onTouchedFn();
  }

  private isValidId(value: number | null | undefined): boolean {
    return typeof value === 'number' && value > 0;
  }
}
