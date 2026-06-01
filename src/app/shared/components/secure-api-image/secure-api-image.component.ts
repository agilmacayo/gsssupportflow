import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiClientService } from '../../../core/services/api-client.service';
import { toApiResourcePath } from '../../utils/api-url.util';

@Component({
  selector: 'app-secure-api-image',
  standalone: true,
  template: `
    @if (objectUrl()) {
      <img [src]="objectUrl()!" [alt]="alt()" [class]="imgClass()" loading="lazy" />
    } @else if (failed()) {
      <span class="secure-api-image-fallback" [attr.title]="alt()">{{ alt() }}</span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-block;
        line-height: 0;
      }

      img {
        display: block;
        max-width: 100%;
      }

      .secure-api-image-fallback {
        font-size: 0.75rem;
        color: #64748b;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecureApiImageComponent implements OnInit {
  private readonly api = inject(ApiClientService);
  private readonly destroyRef = inject(DestroyRef);

  /** Ruta del API (/api/projects/... o /projects/...) o URL absoluta. */
  readonly src = input.required<string>();
  readonly alt = input('');
  readonly imgClass = input('');

  readonly objectUrl = signal<string | null>(null);
  readonly failed = signal(false);

  private blobUrl: string | null = null;

  ngOnInit(): void {
    const path = toApiResourcePath(this.src());
    if (!path) {
      this.failed.set(true);
      return;
    }

    this.api
      .getBlob(path)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          if (!blob.size) {
            this.failed.set(true);
            return;
          }
          this.revokeBlob();
          this.blobUrl = URL.createObjectURL(blob);
          this.objectUrl.set(this.blobUrl);
        },
        error: () => this.failed.set(true),
      });

    this.destroyRef.onDestroy(() => this.revokeBlob());
  }

  private revokeBlob(): void {
    if (this.blobUrl) {
      URL.revokeObjectURL(this.blobUrl);
      this.blobUrl = null;
    }
  }
}
