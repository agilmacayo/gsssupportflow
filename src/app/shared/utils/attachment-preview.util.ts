export interface AttachmentViewerFile {
  fileName: string;
  contentType: string;
  fileSize: number;
  previewUrl?: string;
  downloadUrl?: string;
}

export interface AttachmentViewerData {
  files: AttachmentViewerFile[];
  startIndex?: number;
}

export type AttachmentViewerMode = 'image' | 'pdf' | 'unsupported';

export function isImageAttachmentType(contentType: string, fileName: string): boolean {
  if (contentType?.toLowerCase().startsWith('image/')) {
    return true;
  }
  const ext = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
  return ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'].includes(ext);
}

export function isPdfAttachmentType(contentType: string, fileName: string): boolean {
  if (contentType?.toLowerCase() === 'application/pdf') {
    return true;
  }
  return fileName.toLowerCase().endsWith('.pdf');
}

export function attachmentViewerMode(file: AttachmentViewerFile): AttachmentViewerMode {
  if (isImageAttachmentType(file.contentType, file.fileName)) {
    return 'image';
  }
  if (isPdfAttachmentType(file.contentType, file.fileName)) {
    return 'pdf';
  }
  return 'unsupported';
}

/** Ruta para getBlob: preview en imágenes, download en el resto. */
export function attachmentFetchPath(file: AttachmentViewerFile): string {
  const mode = attachmentViewerMode(file);
  if (mode === 'image' && file.previewUrl) {
    return file.previewUrl;
  }
  return file.downloadUrl ?? file.previewUrl ?? '';
}

export function formatAttachmentBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
