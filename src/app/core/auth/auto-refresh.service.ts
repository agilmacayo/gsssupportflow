import { Injectable, Injector, inject } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AutoRefreshService {
  private readonly injector = inject(Injector);
  private timerId: ReturnType<typeof setTimeout> | null = null;

  schedule(expiresAt: string): void {
    this.stop();
    const expiresMs = new Date(expiresAt).getTime();
    const refreshAt = expiresMs - 2 * 60 * 1000;
    const delay = Math.max(refreshAt - Date.now(), 30_000);
    this.timerId = setTimeout(() => {
      const authService = this.injector.get(AuthService);
      authService.refresh().subscribe({
        error: () => authService.clearSession(),
      });
    }, delay);
  }

  stop(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }
}
