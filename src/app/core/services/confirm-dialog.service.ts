import { Injectable } from '@angular/core';
import Swal, { type SweetAlertOptions } from 'sweetalert2';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private static readonly supportsTopLayer =
    typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

  private readonly swal = Swal.mixin(this.buildOptions());

  confirm(title: string, text: string): Promise<boolean> {
    return this.swal
      .fire({
        title,
        text,
        icon: 'warning',
        showCancelButton: true,
        cancelButtonColor: '#64748b',
        confirmButtonText: 'Sí',
        cancelButtonText: 'Cancelar',
      })
      .then((result) => result.isConfirmed);
  }

  success(message: string): void {
    void this.swal.fire({ icon: 'success', title: 'Éxito', text: message });
  }

  error(message: string): void {
    void this.swal.fire({ icon: 'error', title: 'Error', text: message });
  }

  warning(message: string, title = 'Aviso'): void {
    void this.swal.fire({ icon: 'warning', title, text: message });
  }

  private buildOptions(): SweetAlertOptions {
    const options: SweetAlertOptions = {
      confirmButtonColor: '#2563eb',
      target: 'body',
      /** Evita doble ajuste de scroll con MatDialog (parpadeo del fondo). */
      scrollbarPadding: false,
      animation: true,
      showClass: {
        popup: 'gss-swal-show',
        backdrop: 'gss-swal-backdrop-show',
        icon: 'swal2-icon-show',
      },
      hideClass: {
        popup: 'gss-swal-hide',
        backdrop: 'swal2-backdrop-hide',
        icon: 'swal2-icon-hide',
      },
      /** Capa superior del navegador: por encima de MatDialog sin tocar el DOM después. */
      topLayer: ConfirmDialogService.supportsTopLayer,
    };

    if (!ConfirmDialogService.supportsTopLayer) {
      options.didOpen = () => this.applyLegacyStacking();
    }

    return options;
  }

  /** Solo navegadores sin Popover / topLayer. */
  private applyLegacyStacking(): void {
    const container = Swal.getContainer();
    if (!container) {
      return;
    }
    if (container.parentElement !== document.body) {
      document.body.appendChild(container);
    }
    container.style.setProperty('z-index', String(this.maxOverlayZIndex() + 100), 'important');
  }

  private maxOverlayZIndex(): number {
    let max = 1000;
    const selectors = [
      '.cdk-overlay-container',
      '.cdk-overlay-backdrop',
      '.cdk-overlay-pane',
      '.mat-mdc-dialog-container',
    ];
    for (const selector of selectors) {
      document.querySelectorAll(selector).forEach((el) => {
        const z = Number.parseInt(window.getComputedStyle(el).zIndex, 10);
        if (!Number.isNaN(z) && z > max) {
          max = z;
        }
      });
    }
    return max;
  }
}
