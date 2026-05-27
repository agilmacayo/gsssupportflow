import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards/guest.guard';

export default [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'recover-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./recover-password/recover-password.component').then((m) => m.RecoverPasswordComponent),
  },
  {
    path: 'change-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./change-password/change-password.component').then((m) => m.ChangePasswordComponent),
  },
  {
    path: 'confirm-email',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./confirm-email/confirm-email.component').then((m) => m.ConfirmEmailComponent),
  },
] satisfies Routes;
