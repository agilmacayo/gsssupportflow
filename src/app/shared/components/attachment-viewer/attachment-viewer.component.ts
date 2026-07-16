import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { LucideMinus, LucidePlus, LucideRotateCcw } from '@lucide/angular';
import { saveAs } from 'file-saver';
import { ApiClientService } from '../../../core/services/api-client.service';
import { getApiErrorMessage } from '../../../core/utils/api-error-message';
import { toApiResourcePath } from '../../utils/api-url.util';
import {
  AttachmentViewerData,
  AttachmentViewerMode,
  attachmentFetchPath,
  attachmentViewerMode,
  formatAttachmentBytes,
} from '../../utils/attachment-preview.util';

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 5;
const ZOOM_STEP = 0.25;

@Component({
  selector: 'app-attachment-viewer',
  standalone: true,
  imports: [MatDialogModule, LucidePlus, LucideMinus, LucideRotateCcw],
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

  readonly zoom = signal(1);
  readonly panX = signal(0);
  readonly panY = signal(0);
  readonly isPanning = signal(false);

  readonly formatSize = formatAttachmentBytes;

  readonly currentFile = computed(() => this.data.files[this.index()] ?? null);
  readonly hasMultiple = computed(() => this.data.files.length > 1);
  readonly counterLabel = computed(
    () => `${this.index() + 1} / ${this.data.files.length}`,
  );
  readonly zoomPercentLabel = computed(() => `${Math.round(this.zoom() * 100)}%`);
  readonly canZoomOut = computed(() => this.zoom() > ZOOM_MIN + 0.001);
  readonly canZoomIn = computed(() => this.zoom() < ZOOM_MAX - 0.001);
  readonly imageTransform = computed(
    () => `translate(${this.panX()}px, ${this.panY()}px) scale(${this.zoom()})`,
  );

  private blobUrl: string | null = null;
  private cachedBlob: Blob | null = null;
  private panStartX = 0;
  private panStartY = 0;
  private panOriginX = 0;
  private panOriginY = 0;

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

  zoomIn(): void {
    this.setZoom(this.zoom() + ZOOM_STEP);
  }

  zoomOut(): void {
    this.setZoom(this.zoom() - ZOOM_STEP);
  }

  resetZoom(): void {
    this.zoom.set(1);
    this.panX.set(0);
    this.panY.set(0);
  }

  onImageWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    this.setZoom(this.zoom() + delta);
  }

  onImageDoubleClick(): void {
    if (this.zoom() > 1.01) {
      this.resetZoom();
      return;
    }
    this.setZoom(2);
  }

  onPanStart(event: PointerEvent): void {
    if (event.button !== 0 || this.zoom() <= 1.01) {
      return;
    }
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    this.isPanning.set(true);
    this.panStartX = event.clientX;
    this.panStartY = event.clientY;
    this.panOriginX = this.panX();
    this.panOriginY = this.panY();
  }

  onPanMove(event: PointerEvent): void {
    if (!this.isPanning()) {
      return;
    }
    this.panX.set(this.panOriginX + (event.clientX - this.panStartX));
    this.panY.set(this.panOriginY + (event.clientY - this.panStartY));
  }

  onPanEnd(event: PointerEvent): void {
    if (!this.isPanning()) {
      return;
    }
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture?.(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    this.isPanning.set(false);
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.mode() !== 'image') {
      return;
    }
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      this.zoomIn();
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      this.zoomOut();
    } else if (event.key === '0') {
      event.preventDefault();
      this.resetZoom();
    }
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

  private setZoom(next: number): void {
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(next * 100) / 100));
    this.zoom.set(clamped);
    if (clamped <= 1.01) {
      this.panX.set(0);
      this.panY.set(0);
    }
  }

  private loadCurrent(): void {
    const file = this.currentFile();
    this.resetZoom();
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
