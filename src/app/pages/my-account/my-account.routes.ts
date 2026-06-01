import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./my-account-page/my-account-page.component').then((m) => m.MyAccountPageComponent),
  },
] satisfies Routes;
