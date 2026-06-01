import { getApiErrorMessage } from '../../core/utils/api-error-message';

export type TicketSaveStage = 'create' | 'update' | 'attachments';

const STAGE_FALLBACK: Record<TicketSaveStage, string> = {
  create: 'No se pudo crear el ticket.',
  update: 'No se pudo actualizar el ticket.',
  attachments: 'No se pudieron subir uno o más adjuntos.',
};

export class TicketSaveError extends Error {
  readonly stage: TicketSaveStage;

  constructor(stage: TicketSaveStage, cause: unknown) {
    const message = resolveTicketSaveErrorMessage(stage, cause);
    super(message, { cause });
    this.name = 'TicketSaveError';
    this.stage = stage;
  }
}

export function isTicketSaveError(error: unknown): error is TicketSaveError {
  return error instanceof TicketSaveError;
}

export function resolveTicketSaveErrorMessage(stage: TicketSaveStage, error: unknown): string {
  const detail = getApiErrorMessage(error, '').trim();
  const base = STAGE_FALLBACK[stage];
  return detail ? `${base} ${detail}` : base;
}

export function attachmentWarningAfterSave(
  ticketId: number,
  error: unknown,
): string {
  const detail = getApiErrorMessage(error, '').trim();
  const intro = `El ticket #${ticketId} se guardó correctamente, pero no se pudieron subir los adjuntos.`;
  return detail ? `${intro} ${detail}` : intro;
}

export function attachmentWarningMissingPublicId(ticketId: number): string {
  return `El ticket #${ticketId} se guardó, pero no se pudieron subir los adjuntos (falta el identificador público). Puede agregarlos desde el detalle del ticket.`;
}
