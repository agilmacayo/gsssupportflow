import { HttpErrorResponse } from '@angular/common/http';
import { Answer } from '../models/answer.model';
import { ApiError } from '../services/api-error';

type ValidationBody = Answer<unknown> & {
  errors?: Record<string, string[] | string>;
  title?: string;
};

export function getApiErrorMessage(error: unknown, fallback = 'La solicitud falló.'): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof HttpErrorResponse) {
    const body = error.error as ValidationBody | undefined;
    const fromErrors = extractValidationMessages(body?.errors);
    if (fromErrors) {
      return fromErrors;
    }
    if (body?.message) {
      return body.message;
    }
    if (body?.title && body.title !== 'One or more validation errors occurred.') {
      return body.title;
    }
    if (typeof error.error === 'string' && error.error) {
      return error.error;
    }
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Verifique su conexión.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function extractValidationMessages(errors?: Record<string, string[] | string>): string | null {
  if (!errors) {
    return null;
  }
  const messages = Object.values(errors)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .map((msg) => msg?.trim())
    .filter((msg): msg is string => Boolean(msg));
  return messages.length ? messages.join('\n') : null;
}
