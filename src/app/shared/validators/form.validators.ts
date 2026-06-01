import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

export function plainTextFromHtml(html: string | null | undefined): string {
  if (!html) {
    return '';
  }
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Texto plano para vistas previas (tarjetas, listas), con límite opcional y "..." */
export function plainTextPreview(html: string | null | undefined, maxLength = 120): string {
  const text = plainTextFromHtml(html);
  if (!text) {
    return '';
  }
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength).trimEnd()}...`;
}

export const catalogIdValidators = [Validators.required, Validators.min(1)];

export function descriptionRequiredValidator(maxLength = 4000): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const text = plainTextFromHtml(control.value as string);
    if (!text) {
      return { required: true };
    }
    if (text.length > maxLength) {
      return { maxlength: { requiredLength: maxLength, actualLength: text.length } };
    }
    return null;
  };
}
