import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideBarcode,
  LucideBuilding2,
  LucideChevronDown,
  LucideClipboardList,
  LucideFileBarChart,
  LucideHand,
  LucideKanban,
  LucideLayoutDashboard,
  LucideMonitor,
  LucidePackage,
  LucideSettings,
  LucideShield,
  LucideTicket,
  LucideUserCheck,
  LucideUsers,
  LucideWarehouse,
} from '@lucide/angular';
import { SessionService } from '../../core/auth/session.service';
import { PermissionService } from '../../core/services/permission.service';
import { isNavRouteDisabled } from '../../core/config/feature-flags';

export interface NavItem {
  label: string;
  route?: string;
  icon: string;
  permission?: string;
  adminOnly?: boolean;
  /** Oculta el ítem si el usuario tiene este permiso (p. ej. histórico vs vista global). */
  hideIfPermission?: string;
  /** Oculta el ítem para usuarios con rol técnico. */
  hideForTechnician?: boolean;
  groupId?: string;
  children?: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    LucideLayoutDashboard,
    LucideTicket,
    LucideMonitor,
    LucideUserCheck,
    LucideWarehouse,
    LucideKanban,
    LucideFileBarChart,
    LucideUsers,
    LucideShield,
    LucideBuilding2,
    LucideSettings,
    LucideChevronDown,
  ],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  private readonly permissionService = inject(PermissionService);
  private readonly router = inject(Router);
  readonly sessionService = inject(SessionService);

  @Input() collapsed = false;
  @Input() mobileOpen = false;
  @Output() navigate = new EventEmitter<void>();

  readonly expandedGroups = signal<Record<string, boolean>>({
    tickets: true,
    inventario: true,
    maestros: true,
  });

  /** Fuerza re-render del menú activo tras navegación programática (p. ej. notificaciones). */
  private readonly currentUrl = signal(this.normalizePath(this.router.url));

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/app/dashboard', icon: 'dashboard', permission: 'Dashboard.View' },
    {
      label: 'Tickets',
      icon: 'ticket',
      groupId: 'tickets',
      permission: 'Tickets.View',
      children: [
        { label: 'Mis Tickets', route: '/app/tickets/my', icon: 'ticket', permission: 'Tickets.View' },
        {
          label: 'Todos los tickets',
          route: '/app/tickets/history',
          icon: 'ticket',
          permission: 'Tickets.View',
          hideIfPermission: 'Tickets.ViewAll',
        },
        { label: 'Toma de Casos', route: '/app/tickets/take-cases', icon: 'hand', permission: 'Tickets.TakeCase' },
        { label: 'Todos los Tickets', route: '/app/tickets', icon: 'ticket', permission: 'Tickets.ViewAll' },
      ],
    },
    { label: 'Asignaciones', route: '/app/assignments', icon: 'assignment', permission: 'Equipment.View', hideForTechnician: true },
    {
      label: 'Inventario',
      icon: 'warehouse',
      groupId: 'inventario',
      permission: 'Inventory.View',
      hideForTechnician: true,
      children: [
        { label: 'Consumibles', route: '/app/consumables', icon: 'package', permission: 'Inventory.View', hideForTechnician: true },
        { label: 'Serialización', route: '/app/equipment-serialization', icon: 'barcode', permission: 'Equipment.View', hideForTechnician: true },
        {
          label: 'Solicitudes',
          route: '/app/consumables/purchase-requests',
          icon: 'clipboard',
          permission: 'Inventory.View',
          hideForTechnician: true,
        },
      ],
    },
    { label: 'Proyectos', route: '/app/projects', icon: 'kanban', permission: 'Projects.View' },
    {
      label: 'Maestros',
      icon: 'settings',
      groupId: 'maestros',
      permission: 'Users.View',
      adminOnly: true,
      children: [
        {
          label: 'Equipos',
          route: '/app/equipment',
          icon: 'monitor',
          permission: 'Equipment.View',
          adminOnly: true,
        },
        {
          label: 'Departamentos',
          route: '/app/masters/departments',
          icon: 'settings',
          permission: 'Users.View',
          adminOnly: true,
        },
        {
          label: 'Marcas',
          route: '/app/masters/brands',
          icon: 'settings',
          permission: 'Equipment.View',
          adminOnly: true,
        },
        {
          label: 'Modelos',
          route: '/app/masters/models',
          icon: 'settings',
          permission: 'Equipment.View',
          adminOnly: true,
        },
        {
          label: 'Colores',
          route: '/app/masters/colors',
          icon: 'settings',
          permission: 'Equipment.View',
          adminOnly: true,
        },
      ],
    },
    {
      label: 'Reportes',
      route: '/app/reports',
      icon: 'reports',
      permission: 'Tickets.ViewAll',
      adminOnly: true,
    },
    { label: 'Usuarios', route: '/app/users', icon: 'users', permission: 'Users.View' },
    { label: 'Roles', route: '/app/roles', icon: 'shield', permission: 'Users.View' },
    { label: 'Organización', route: '/app/organization', icon: 'organization', permission: 'Organization.View' },
    { label: 'Configuración', route: '/app/settings', icon: 'settings' },
  ];

  readonly visibleItems = computed(() => {
    if (this.sessionService.isEndUser()) {
      return this.endUserNavItems.filter((item) => this.canShow(item));
    }
    return this.navItems
      .filter((item) => !this.isItemHidden(item))
      .filter((item) => this.canShow(item))
      .map((item) => ({
        ...item,
        children: item.children?.filter((c) => this.canShow(c) && !this.isNavChildHidden(c)),
      }))
      .filter((item) => !item.children || item.children.length > 0);
  });

  private readonly endUserNavItems: NavItem[] = [
    { label: 'Mis Tickets', route: '/app/tickets/my', icon: 'ticket', permission: 'Tickets.View' },
    { label: 'Todos los tickets', route: '/app/tickets/history', icon: 'ticket', permission: 'Tickets.View' },
  ];

  constructor() {
    this.syncExpandedFromUrl(this.router.url);
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.currentUrl.set(this.normalizePath(e.urlAfterRedirects));
        this.syncExpandedFromUrl(e.urlAfterRedirects);
      });
  }

  private isItemHidden(item: NavItem): boolean {
    if (item.route && isNavRouteDisabled(item.route)) {
      return true;
    }
    if (item.children?.length) {
      return item.children.every((c) => !c.route || isNavRouteDisabled(c.route));
    }
    return false;
  }

  private canShow(item: NavItem): boolean {
    if (item.hideForTechnician && this.sessionService.hasTechnicianTicketWorkflow()) {
      return false;
    }
    if (item.adminOnly && !this.sessionService.isAdmin()) {
      return false;
    }
    if (!item.permission) {
      return true;
    }
    if (item.children?.length) {
      return item.children.some((c) => this.canShow(c) && !this.isNavChildHidden(c));
    }
    return this.permissionService.hasPermission(item.permission);
  }

  private isNavChildHidden(item: NavItem): boolean {
    if (!item.hideIfPermission) {
      return false;
    }
    return this.permissionService.hasPermission(item.hideIfPermission);
  }

  toggleGroup(groupId: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.expandedGroups.update((state) => ({
      ...state,
      [groupId]: !(state[groupId] ?? false),
    }));
  }

  isGroupExpanded(groupId: string): boolean {
    return this.expandedGroups()[groupId] ?? false;
  }

  isRouteActive(route: string): boolean {
    const current = this.currentUrl();
    const target = this.normalizePath(route);

    if (current === target) {
      return true;
    }

    if (!this.routeAllowsChildPaths(target)) {
      return false;
    }

    if (!current.startsWith(`${target}/`)) {
      return false;
    }

    if (target === '/app/tickets') {
      const firstSegment = current.slice(target.length + 1).split('/')[0];
      return !['my', 'history', 'take-cases', 'new'].includes(firstSegment);
    }

    return true;
  }

  private routeAllowsChildPaths(route: string): boolean {
    return (
      route === '/app/projects' ||
      route === '/app/tickets' ||
      route === '/app/assignments' ||
      route === '/app/equipment' ||
      route === '/app/users' ||
      route === '/app/roles' ||
      route === '/app/organization' ||
      route.startsWith('/app/masters/') ||
      route.startsWith('/app/consumables')
    );
  }

  navigateTo(route: string, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const current = this.normalizePath(this.router.url);
    const target = this.normalizePath(route);
    if (current !== target) {
      void this.router.navigateByUrl(route).then(() => {
        this.currentUrl.set(this.normalizePath(this.router.url));
      });
    }
    this.onNavClick();
  }

  private normalizePath(url: string): string {
    return url.split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
  }

  onNavClick(): void {
    this.navigate.emit();
  }

  private isEquipmentRoute(url: string): boolean {
    const path = url.split('?')[0];
    return /\/app\/equipment(\/|$)/.test(path);
  }

  private syncExpandedFromUrl(url: string): void {
    const patch: Record<string, boolean> = {};
    if (url.includes('/tickets')) {
      patch['tickets'] = true;
    }
    if (
      url.includes('/consumables') ||
      url.includes('/inventory') ||
      url.includes('/equipment-serialization')
    ) {
      patch['inventario'] = true;
    }
    if (url.includes('/masters') || this.isEquipmentRoute(url)) {
      patch['maestros'] = true;
    }
    if (Object.keys(patch).length) {
      this.expandedGroups.update((state) => ({ ...state, ...patch }));
    }
  }
}
