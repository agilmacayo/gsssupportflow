import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

export const TICKET_TITLE_MAX = 200;
export const TICKET_DESCRIPTION_MAX = 4000;

export function plainTextFromHtml(html: string | null | undefined): string {
  return (html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const ticketCatalogIdValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'number' && value > 0 ? null : { catalogRequired: true };
};

export const ticketDescriptionValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const text = plainTextFromHtml(control.value as string);
  if (!text) {
    return { required: true };
  }
  if (text.length > TICKET_DESCRIPTION_MAX) {
    return { maxlength: { requiredLength: TICKET_DESCRIPTION_MAX, actualLength: text.length } };
  }
  return null;
};

export const ticketTitleValidators = [
  Validators.required,
  Validators.maxLength(TICKET_TITLE_MAX),
];

export const ticketTypeIdValidators = [ticketCatalogIdValidator];
export const ticketPriorityIdValidators = [ticketCatalogIdValidator];
export const ticketDescriptionValidators = [ticketDescriptionValidator];
