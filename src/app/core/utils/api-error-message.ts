import { HttpErrorResponse } from '@angular/common/http';
import { Answer } from '../models/answer.model';
import { ApiError } from '../services/api-error';

export function getApiErrorMessage(error: unknown, fallback = 'La solicitud falló.'): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof HttpErrorResponse) {
    const body = error.error as Answer<unknown> | undefined;
    if (body?.message) {
      return body.message;
    }
    if (typeof error.error === 'string' && error.error) {
      return error.error;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
