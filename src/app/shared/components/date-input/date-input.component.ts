import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  forwardRef,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideCalendar } from '@lucide/angular';
import {
  isoDateFromDate,
  isoToDateInputEs,
  maskDateInputEs,
  parseDateInputEs,
} from '../../utils/date-input.util';

@Component({
  selector: 'app-date-input',
  standalone: true,
  imports: [LucideCalendar],
  template: `
    <div class="date-input-wrap">
      <input
        #textInput
        type="text"
        class="date-input-field"
        [attr.id]="inputId() || null"
        [attr.placeholder]="placeholder()"
        [attr.aria-label]="ariaLabel() || null"
        [disabled]="isDisabled()"
        maxlength="10"
        inputmode="numeric"
        autocomplete="off"
        (input)="onTextInput($event)"
        (focus)="onFocus()"
        (blur)="onBlur()"
      />
      <button
        type="button"
        class="date-input-picker-btn"
        [disabled]="isDisabled()"
        [attr.aria-label]="'Abrir calendario'"
        (click)="openCalendar($event)"
      >
        <svg lucideCalendar [size]="18" />
      </button>
      <input
        #nativePicker
        type="date"
        class="date-input-native"
        tabindex="-1"
        aria-hidden="true"
        [disabled]="isDisabled()"
        (change)="onNativePickerChange($event)"
      />
    </div>
  `,
  styles: [
    `
      .date-input-wrap {
        position: relative;
        display: flex;
        align-items: stretch;
        width: 100%;
      }

      .date-input-field {
        flex: 1;
        min-width: 0;
        box-sizing: border-box;
        padding: 0.75rem 2.5rem 0.75rem 1rem;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 0.9375rem;
        font-family: inherit;
        background: #fff;
        color: #1e293b;
      }

      .date-input-field:focus {
        outline: none;
        border-color: #0061d5;
        box-shadow: 0 0 0 3px rgba(0, 97, 213, 0.1);
      }

      .date-input-field:disabled {
        opacity: 0.65;
        cursor: not-allowed;
        background: #f1f5f9;
      }

      .date-input-picker-btn {
        position: absolute;
        right: 0;
        top: 0;
        bottom: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 2.25rem;
        padding: 0;
        border: none;
        border-radius: 0 6px 6px 0;
        background: transparent;
        color: #64748b;
        cursor: pointer;
      }

      .date-input-picker-btn:hover:not(:disabled) {
        color: #0061d5;
        background: rgba(0, 97, 213, 0.06);
      }

      .date-input-picker-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .date-input-native {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
        opacity: 0;
        pointer-events: none;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DateInputComponent),
      multi: true,
    },
  ],
})
export class DateInputComponent implements ControlValueAccessor {
  readonly inputId = input<string | undefined>();
  readonly placeholder = input('dd/mm/yyyy');
  readonly ariaLabel = input<string | undefined>();

  readonly isDisabled = signal(false);

  private readonly textInput = viewChild<ElementRef<HTMLInputElement>>('textInput');
  private readonly nativePicker = viewChild<ElementRef<HTMLInputElement>>('nativePicker');

  private isoValue = '';
  private focused = false;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    if (this.focused) {
      return;
    }
    this.isoValue = (value ?? '').trim();
    this.syncTextFromIso();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  onFocus(): void {
    this.focused = true;
  }

  onTextInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const masked = maskDateInputEs(el.value);
    el.value = masked;

    if (!masked.trim()) {
      this.isoValue = '';
      this.onChange('');
      this.syncNativePicker('');
      return;
    }

    const parsed = parseDateInputEs(masked);
    if (parsed && masked.length === 10) {
      this.isoValue = isoDateFromDate(parsed);
      this.onChange(this.isoValue);
      this.syncNativePicker(this.isoValue);
    } else {
      this.isoValue = '';
      this.onChange('');
    }
  }

  onBlur(): void {
    this.focused = false;
    const el = this.textInput()?.nativeElement;
    const raw = (el?.value ?? '').trim();

    if (!raw) {
      this.isoValue = '';
      if (el) {
        el.value = '';
      }
      this.onChange('');
      this.syncNativePicker('');
      this.onTouched();
      return;
    }

    const parsed = parseDateInputEs(raw);
    if (parsed) {
      this.isoValue = isoDateFromDate(parsed);
      const display = isoToDateInputEs(this.isoValue);
      if (el) {
        el.value = display;
      }
      this.onChange(this.isoValue);
      this.syncNativePicker(this.isoValue);
    } else if (el) {
      el.value = '';
      this.isoValue = '';
      this.onChange('');
      this.syncNativePicker('');
    }

    this.onTouched();
  }

  openCalendar(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.isDisabled()) {
      return;
    }
    const picker = this.nativePicker()?.nativeElement;
    if (!picker) {
      return;
    }
    picker.value = this.isoValue || '';
    picker.showPicker?.();
  }

  onNativePickerChange(event: Event): void {
    const iso = (event.target as HTMLInputElement).value;
    if (!iso) {
      this.isoValue = '';
      this.syncTextFromIso();
      this.onChange('');
      return;
    }
    this.isoValue = iso;
    this.syncTextFromIso();
    this.onChange(iso);
  }

  private syncTextFromIso(): void {
    const display = isoToDateInputEs(this.isoValue);
    const el = this.textInput()?.nativeElement;
    if (el) {
      el.value = display;
    }
    this.syncNativePicker(this.isoValue);
  }

  private syncNativePicker(iso: string): void {
    const picker = this.nativePicker()?.nativeElement;
    if (picker) {
      picker.value = iso;
    }
  }
}
