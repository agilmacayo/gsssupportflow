import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { plainTextFromHtml } from '../../../shared/validators/form.validators';

export const TASK_TITLE_MAX = 200;
export const TASK_DESCRIPTION_MAX = 4000;

export const taskTitleValidators = [Validators.required, Validators.maxLength(TASK_TITLE_MAX)];

export const taskDescriptionValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const text = plainTextFromHtml(control.value as string);
  if (!text) {
    return null;
  }
  if (text.length > TASK_DESCRIPTION_MAX) {
    return { maxlength: { requiredLength: TASK_DESCRIPTION_MAX, actualLength: text.length } };
  }
  return null;
};
