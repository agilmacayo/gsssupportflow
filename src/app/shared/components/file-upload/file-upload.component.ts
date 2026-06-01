import { Component, output, signal } from '@angular/core';
import { LucideCloudUpload, LucideX } from '@lucide/angular';
import { APP_CONSTANTS } from '../../../core/constants/app.constants';

export interface PendingUploadFile {
  file: File;
  name: string;
  sizeLabel: string;
}

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [LucideCloudUpload, LucideX],
  templateUrl: './file-upload.component.html',
  styleUrl: './file-upload.component.scss',
})
export class FileUploadComponent {
  filesChanged = output<PendingUploadFile[]>();

  readonly pending = signal<PendingUploadFile[]>([]);
  error = '';
  accept = APP_CONSTANTS.allowedFileExtensions.join(',');

  onFileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.addFiles(Array.from(input.files));
      input.value = '';
    }
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const list = event.dataTransfer?.files;
    if (list?.length) {
      this.addFiles(Array.from(list));
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onPaste(event: ClipboardEvent): void {
    const files = this.filesFromClipboard(event);
    if (!files.length) {
      return;
    }
    event.preventDefault();
    this.addFiles(files);
  }

  private filesFromClipboard(event: ClipboardEvent): File[] {
    const dt = event.clipboardData;
    if (!dt) {
      return [];
    }
    const fromList = dt.files?.length ? Array.from(dt.files) : [];
    if (fromList.length) {
      return fromList;
    }
    const files: File[] = [];
    for (let i = 0; i < dt.items.length; i++) {
      const item = dt.items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) {
          files.push(file);
        }
      }
    }
    return files;
  }

  remove(index: number): void {
    const next = this.pending().filter((_, i) => i !== index);
    this.pending.set(next);
    this.filesChanged.emit(next);
  }

  clear(): void {
    this.pending.set([]);
    this.error = '';
    this.filesChanged.emit([]);
  }

  private addFiles(files: File[]): void {
    const valid: PendingUploadFile[] = [];
    for (const file of files) {
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      if (!APP_CONSTANTS.allowedFileExtensions.includes(ext)) {
        this.error = `Formato no permitido: ${ext}`;
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        this.error = 'Cada archivo debe ser menor a 10 MB.';
        continue;
      }
      valid.push({
        file,
        name: file.name,
        sizeLabel: this.formatSize(file.size),
      });
    }
    if (!valid.length) return;
    this.error = '';
    const next = [...this.pending(), ...valid];
    this.pending.set(next);
    this.filesChanged.emit(next);
  }

  private formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
