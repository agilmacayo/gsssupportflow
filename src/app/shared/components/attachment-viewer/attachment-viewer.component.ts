import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { saveAs } from 'file-saver';
import { ApiClientService } from '../../../core/services/api-client.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { toApiResourcePath } from '../../utils/api-url.util';
import {
  AttachmentViewerData,
  AttachmentViewerFile,
  AttachmentViewerMode,
  attachmentFetchPath,
  attachmentViewerMode,
  formatAttachmentBytes,
} from '../../utils/attachment-preview.util';

@Component({
  selector: 'app-attachment-viewer',
  standalone: true,
  imports: [MatDialogModule],
  templateUrl: './attachment-viewer.component.html',
  styleUrl: './attachment-viewer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttachmentViewerComponent implements OnInit {
  private readonly api = inject(ApiClientService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  readonly dialogRef = inject(MatDialogRef<AttachmentViewerComponent>);
  readonly data = inject<AttachmentViewerData>(MAT_DIALOG_DATA);

  readonly index = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly objectUrl = signal<string | null>(null);
  readonly pdfUrl = signal<SafeResourceUrl | null>(null);
  readonly mode = signal<AttachmentViewerMode>('unsupported');

  readonly formatSize = formatAttachmentBytes;

  readonly currentFile = computed(() => this.data.files[this.index()] ?? null);
  readonly hasMultiple = computed(() => this.data.files.length > 1);
  readonly counterLabel = computed(
    () => `${this.index() + 1} / ${this.data.files.length}`,
  );

  private blobUrl: string | null = null;
  private cachedBlob: Blob | null = null;

  ngOnInit(): void {
    this.index.set(this.data.startIndex ?? 0);
    this.destroyRef.onDestroy(() => this.revokeBlob());
    this.loadCurrent();
  }

  prev(): void {
    if (this.index() <= 0) {
      return;
    }
    this.index.update((i) => i - 1);
    this.loadCurrent();
  }

  next(): void {
    if (this.index() >= this.data.files.length - 1) {
      return;
    }
    this.index.update((i) => i + 1);
    this.loadCurrent();
  }

  download(): void {
    const file = this.currentFile();
    if (!file) {
      return;
    }
    if (this.cachedBlob) {
      saveAs(this.cachedBlob, file.fileName);
      return;
    }
    const path = toApiResourcePath(file.downloadUrl ?? attachmentFetchPath(file));
    if (!path) {
      return;
    }
    this.api
      .getBlob(path)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => saveAs(blob, file.fileName),
        error: () => this.error.set('No se pudo descargar el archivo.'),
      });
  }

  private loadCurrent(): void {
    const file = this.currentFile();
    this.revokeBlob();
    this.cachedBlob = null;
    this.objectUrl.set(null);
    this.pdfUrl.set(null);
    this.error.set(null);

    if (!file) {
      this.loading.set(false);
      this.error.set('Archivo no disponible.');
      return;
    }

    const viewMode = attachmentViewerMode(file);
    this.mode.set(viewMode);

    if (viewMode === 'unsupported') {
      this.loading.set(false);
      return;
    }

    const path = toApiResourcePath(attachmentFetchPath(file));
    if (!path) {
      this.loading.set(false);
      this.error.set('Ruta de archivo no disponible.');
      return;
    }

    this.loading.set(true);
    this.api
      .getBlob(path)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const displayBlob =
            viewMode === 'pdf' && blob.type !== 'application/pdf'
              ? new Blob([blob], { type: 'application/pdf' })
              : blob;
          this.cachedBlob = displayBlob;
          this.blobUrl = URL.createObjectURL(displayBlob);
          if (viewMode === 'pdf') {
            this.pdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.blobUrl));
          } else {
            this.objectUrl.set(this.blobUrl);
          }
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(getApiErrorMessage(err, 'No se pudo cargar el archivo.'));
        },
      });
  }

  private revokeBlob(): void {
    if (this.blobUrl) {
      URL.revokeObjectURL(this.blobUrl);
      this.blobUrl = null;
    }
  }
}
