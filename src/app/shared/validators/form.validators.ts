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
