import { Plugin, PluginKey } from 'prosemirror-state';

export type PasteFilesHandler = (files: File[]) => void;

const PASTE_FILES_PLUGIN_KEY = new PluginKey('gssPasteFilesAsAttachments');

/** Extrae archivos del portapapeles o del drag&drop. */
export function filesFromDataTransfer(dt: DataTransfer | null | undefined): File[] {
  if (!dt) {
    return [];
  }

  const fromList = dt.files?.length ? Array.from(dt.files) : [];
  if (fromList.length) {
    return fromList.map(normalizeClipboardFile);
  }

  const files: File[] = [];
  for (let i = 0; i < (dt.items?.length ?? 0); i++) {
    const item = dt.items[i];
    if (item.kind === 'file') {
      const file = item.getAsFile();
      if (file) {
        files.push(normalizeClipboardFile(file, i));
      }
    }
  }
  return files;
}

/** Convierte capturas sin nombre en archivos con extensión válida. */
export function normalizeClipboardFile(file: File, index = 0): File {
  const hasExt = file.name.includes('.') && !file.name.endsWith('.');
  if (hasExt) {
    return file;
  }

  const ext = extensionForMime(file.type);
  if (!ext) {
    return file;
  }

  return new File([file], `imagen-pegada-${Date.now()}-${index + 1}${ext}`, {
    type: file.type,
    lastModified: file.lastModified,
  });
}

function extensionForMime(mime: string): string | null {
  switch (mime.toLowerCase()) {
    case 'image/png':
      return '.png';
    case 'image/jpeg':
    case 'image/jpg':
      return '.jpg';
    case 'image/webp':
      return '.webp';
    case 'image/gif':
      return '.gif';
    case 'application/pdf':
      return '.pdf';
    default:
      return null;
  }
}

/** Quita etiquetas <img> del HTML pegado (texto sí se conserva). */
export function stripImagesFromHtml(html: string): string {
  return html
    .replace(/<img\b[^>]*>/gi, '')
    .replace(/<\/img>/gi, '');
}

/** Extrae archivos desde <img src="data:image/..."> del HTML del portapapeles. */
export function filesFromHtmlImageDataUrls(html: string): File[] {
  const files: File[] = [];
  const re = /<img[^>]+src=["'](data:image\/[a-zA-Z0-9+.-]+;base64,[^"']+)["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = re.exec(html)) !== null) {
    const file = dataUrlToFile(match[1], index++);
    if (file) {
      files.push(file);
    }
  }
  return files;
}

function dataUrlToFile(dataUrl: string, index: number): File | null {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/i.exec(dataUrl);
  if (!match) {
    return null;
  }

  const mime = match[1].toLowerCase();
  const ext = extensionForMime(mime) ?? '.png';
  try {
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], `imagen-pegada-${Date.now()}-${index + 1}${ext}`, { type: mime });
  } catch {
    return null;
  }
}

/**
 * Plugin ProseMirror: al pegar/soltar archivos o imágenes,
 * no los inserta en el editor y los entrega al callback (adjuntos).
 */
export function createPasteFilesAsAttachmentsPlugin(onFiles: PasteFilesHandler): Plugin {
  return new Plugin({
    key: PASTE_FILES_PLUGIN_KEY,
    props: {
      handlePaste(_view, event) {
        const clipboard = event.clipboardData;
        const files = filesFromDataTransfer(clipboard);
        if (files.length) {
          event.preventDefault();
          onFiles(files);
          return true;
        }

        const html = clipboard?.getData('text/html') ?? '';
        if (html && /<img\b/i.test(html)) {
          const fromDataUrls = filesFromHtmlImageDataUrls(html);
          if (fromDataUrls.length) {
            onFiles(fromDataUrls);
          }
          // Continuar el pegado: transformPastedHTML quita las <img> y deja el texto.
        }

        return false;
      },
      handleDrop(_view, event) {
        const files = filesFromDataTransfer(event.dataTransfer);
        if (!files.length) {
          return false;
        }
        event.preventDefault();
        onFiles(files);
        return true;
      },
      transformPastedHTML(html: string) {
        return stripImagesFromHtml(html);
      },
    },
  });
}
