import { FormControl } from '@angular/forms';
import { Editor } from 'ngx-editor';
import { plainTextFromHtml } from '../validators/form.validators';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeEditorPlainText(value: string): string {
  return value
    .replace(/\u200b/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();
}

/** Texto visible del documento ProseMirror (fuente fiable tras pegar). */
export function readNgxEditorPlainText(editor: Editor | undefined, fallbackHtml = ''): string {
  const fromDoc = editor?.view?.state.doc.textContent;
  if (fromDoc?.trim()) {
    return normalizeEditorPlainText(fromDoc);
  }

  const editable = editor?.view?.dom?.querySelector<HTMLElement>(
    '.NgxEditor__Content, [contenteditable="true"]',
  );
  const fromDom = editable?.textContent;
  if (fromDom?.trim()) {
    return normalizeEditorPlainText(fromDom);
  }

  return plainTextFromHtml(fallbackHtml);
}

/** HTML mínimo compatible con el sanitizador del API. */
export function buildSafeRichTextHtml(plain: string): string {
  const normalized = normalizeEditorPlainText(plain);
  if (!normalized) {
    return '';
  }

  const lines = normalized.split('\n');
  const body = lines.map((line) => escapeHtml(line)).join('<br>');
  return `<p>${body}</p>`;
}

/**
 * Obtiene la descripción lista para enviar al API.
 * Siempre reenvuelve el texto visible en HTML permitido por el servidor.
 */
export function buildNgxEditorDescriptionPayload(
  editor: Editor | undefined,
  control: FormControl<string>,
): string | undefined {
  const plain = readNgxEditorPlainText(editor, control.value);
  if (!plain) {
    if (control.value) {
      control.setValue('', { emitEvent: false });
    }
    return undefined;
  }

  const html = buildSafeRichTextHtml(plain);

  if (control.value !== html) {
    control.setValue(html, { emitEvent: false });
  }
  return html;
}
