import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  confirm(title: string, text: string): Promise<boolean> {
    return Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#2563eb',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí',
      cancelButtonText: 'Cancelar',
    }).then((result) => result.isConfirmed);
  }

  success(message: string): void {
    void Swal.fire({ icon: 'success', title: 'Éxito', text: message, confirmButtonColor: '#2563eb' });
  }

  error(message: string): void {
    void Swal.fire({ icon: 'error', title: 'Error', text: message, confirmButtonColor: '#2563eb' });
  }
}
