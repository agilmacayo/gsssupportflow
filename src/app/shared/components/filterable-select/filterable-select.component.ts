import { Component, forwardRef, input } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';

export interface FilterableSelectOption {
  id: number;
  label: string;
}

@Component({
  selector: 'app-filterable-select',
  standalone: true,
  imports: [SelectModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FilterableSelectComponent),
      multi: true,
    },
  ],
  template: `
    <p-select
      [inputId]="inputId()"
      [options]="options()"
      optionLabel="label"
      optionValue="id"
      [placeholder]="placeholder()"
      [(ngModel)]="value"
      (ngModelChange)="onSelect($event)"
      (onBlur)="onTouchedFn()"
      [disabled]="disabled"
      [filter]="true"
      filterBy="label"
      [showClear]="true"
      appendTo="body"
      emptyMessage="Sin opciones"
      emptyFilterMessage="Sin resultados"
      class="filterable-select-field w-full"
    />
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      :host ::ng-deep .filterable-select-field.p-select {
        width: 100%;
        min-height: 2.75rem;
        align-items: center;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        background: #fff;
        box-shadow: none;
      }

      :host ::ng-deep .filterable-select-field .p-select-label {
        min-height: 2.75rem;
        padding: 0.75rem 1rem;
        display: flex;
        align-items: center;
        font-size: 0.9375rem;
        line-height: 1.25;
        color: #0f172a;
      }

      :host ::ng-deep .filterable-select-field .p-select-dropdown {
        width: 2.75rem;
        color: #64748b;
      }

      :host ::ng-deep .filterable-select-field.p-focus {
        border-color: #0061d5;
        box-shadow: 0 0 0 3px rgba(0, 97, 213, 0.1);
      }
    `,
  ],
})
export class FilterableSelectComponent implements ControlValueAccessor {
  readonly options = input.required<FilterableSelectOption[]>();
  readonly placeholder = input('Seleccionar...');
  readonly inputId = input('');

  value: number | null = null;
  disabled = false;

  private onChangeFn: (value: number | null) => void = () => undefined;
  onTouchedFn: () => void = () => undefined;

  writeValue(value: number | null | undefined): void {
    this.value = this.isValidId(value) ? value! : null;
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  onSelect(value: number | null): void {
    const next = this.isValidId(value) ? value! : null;
    this.value = next;
    this.onChangeFn(next);
    this.onTouchedFn();
  }

  private isValidId(value: number | null | undefined): boolean {
    return typeof value === 'number' && value > 0;
  }
}
