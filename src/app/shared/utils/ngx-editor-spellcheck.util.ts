import { Editor } from 'ngx-editor';
import { Plugin, PluginKey } from 'prosemirror-state';

const SPELLCHECK_PLUGIN_KEY = new PluginKey('gssSpellcheck');

/** Plugin ProseMirror: spellcheck en el nodo editable real (NgxEditor__Content). */
function spellcheckPlugin(): Plugin {
  return new Plugin({
    key: SPELLCHECK_PLUGIN_KEY,
    props: {
      attributes: {
        spellcheck: 'true',
        lang: 'es',
      },
    },
  });
}

/** Editor ngx-editor con corrector ortográfico del navegador (español). */
export function createNgxEditorWithSpellcheck(): Editor {
  return new Editor({
    attributes: {
      spellcheck: 'true',
      lang: 'es',
    },
    plugins: [spellcheckPlugin()],
  });
}

/** Refuerza spellcheck tras montar el componente o al enfocar (p. ej. modal). */
export function patchNgxEditorSpellcheck(editor: Editor | undefined): void {
  const dom = editor?.view?.dom;
  if (!dom) {
    return;
  }

  const targets: Element[] = [dom];
  dom
    .querySelectorAll('.NgxEditor__Content, [contenteditable="true"]')
    .forEach((node) => targets.push(node));

  for (const el of targets) {
    el.setAttribute('spellcheck', 'true');
    el.setAttribute('lang', 'es');
    // Propiedad DOM (algunos navegadores la requieren además del atributo)
    (el as HTMLElement).spellcheck = true;
  }
}
