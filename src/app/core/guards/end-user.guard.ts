import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../auth/session.service';

const END_USER_ALLOWED = [
  /^\/app\/?$/,
  /^\/app\/my-account$/,
  /^\/app\/tickets\/my$/,
  /^\/app\/tickets\/history$/,
  /^\/app\/tickets\/new$/,
  /^\/app\/tickets\/\d+$/,
  /^\/app\/tickets\/[0-9a-f-]{36}$/i,
];

/** Usuario (solicitante): solo Mis Tickets, detalle y alta de ticket. */
export const endUserGuard: CanActivateFn = (_route, state) => {
  const sessionService = inject(SessionService);
  if (!sessionService.isEndUser()) {
    return true;
  }

  const path = state.url.split('?')[0].split('#')[0];
  if (END_USER_ALLOWED.some((pattern) => pattern.test(path))) {
    return true;
  }

  return inject(Router).createUrlTree(['/app/tickets/my']);
};
