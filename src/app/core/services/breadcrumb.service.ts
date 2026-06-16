import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { isTicketPublicId } from '../../shared/utils/ticket-route.util';

export interface BreadcrumbItem {
  label: string;
  url?: string;
}

const SEGMENT_LABELS: Record<string, string> = {
  app: '',
  dashboard: 'Dashboard',
  tickets: 'Tickets',
  my: 'Mis Tickets',
  history: 'Todos los tickets',
  'take-cases': 'Toma de Casos',
  new: 'Nuevo',
  edit: 'Editar',
  equipment: 'Equipos',
  'equipment-serialization': 'Serialización',
  serialize: 'Nueva Serialización',
  assignments: 'Asignaciones',
  consumables: 'Consumibles',
  inventory: 'Inventario',
  'purchase-requests': 'Solicitudes de Compra',
  'printer-refills': 'Recargas de Impresora',
  kardex: 'Kardex',
  projects: 'Proyectos',
  board: 'Tablero Kanban',
  masters: 'Maestros',
  departments: 'Departamentos',
  brands: 'Marcas',
  models: 'Modelos',
  colors: 'Colores',
  reports: 'Reportes',
  users: 'Usuarios',
  roles: 'Roles',
  organization: 'Organización',
  settings: 'Configuración',
  'my-account': 'Mi cuenta',
};

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private readonly router = inject(Router);

  readonly items = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.buildFromUrl(this.router.url)),
    ),
    { initialValue: this.buildFromUrl(this.router.url) },
  );

  private buildFromUrl(url: string): BreadcrumbItem[] {
    const path = url.split('?')[0];
    const segments = path.split('/').filter((s) => s && s !== 'app');
    const crumbs: BreadcrumbItem[] = [{ label: 'Dashboard', url: '/app/dashboard' }];

    if (segments.length === 0 || (segments.length === 1 && segments[0] === 'dashboard')) {
      return [{ label: 'Dashboard' }];
    }

    let acc = '/app';
    segments.forEach((seg, index) => {
      if (seg === 'dashboard') {
        return;
      }
      if (isTicketPublicId(seg)) {
        crumbs.push({ label: 'Ticket' });
        return;
      }
      acc += `/${seg}`;
      const label = SEGMENT_LABELS[seg] ?? seg;
      const isLast = index === segments.length - 1;
      crumbs.push(isLast ? { label } : { label, url: acc });
    });

    if (crumbs[0]?.url && segments[0] !== 'dashboard') {
      return crumbs;
    }

    return crumbs.length > 1 ? crumbs.slice(1) : crumbs;
  }
}
