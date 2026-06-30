import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

/** Elimina bloques que el API descarta y que inflan el contador local sin aportar texto visible. */
function stripNonRichTextBlocks(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

export function plainTextFromHtml(html: string | null | undefined): string {
  if (!html) {
    return '';
  }
  return stripNonRichTextBlocks(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u200b/g, '')
    .replace(/\u00a0/g, ' ')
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
