import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Output,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideChevronDown, LucideLogOut, LucideMenu, LucideUser } from '@lucide/angular';
import { AuthService } from '../../core/auth/auth.service';
import { SessionService } from '../../core/auth/session.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { PermissionService } from '../../core/services/permission.service';
import { BreadcrumbService } from '../../core/services/breadcrumb.service';
import { NotificationPanelComponent } from '../../shared/components/notification-panel/notification-panel.component';
import { roleNameLabelEs, userDisplayNameEs } from '../../shared/utils/display-labels';
import { isTechnicianRole } from '../../shared/utils/user-role.util';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterLink,
    LucideMenu,
    LucideChevronDown,
    LucideUser,
    LucideLogOut,
    NotificationPanelComponent,
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  private readonly authService = inject(AuthService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly router = inject(Router);
  private readonly permissionService = inject(PermissionService);

  readonly sessionService = inject(SessionService);
  readonly breadcrumbService = inject(BreadcrumbService);
  readonly userDisplayName = userDisplayNameEs;
  readonly roleDisplayName = roleNameLabelEs;

  private readonly userMenuRef = viewChild<ElementRef<HTMLElement>>('userMenu');

  readonly userMenuOpen = signal(false);

  readonly showNotifications = computed(() => {
    const user = this.sessionService.currentUser();
    if (!user) {
      return false;
    }
    this.permissionService.permissions();
    return (
      isTechnicianRole(user.roleName) ||
      this.sessionService.isTechnician() ||
      this.permissionService.hasPermission('Notifications.View') ||
      this.permissionService.hasPermission('Tickets.TakeCase')
    );
  });

  @Output() menuToggle = new EventEmitter<void>();

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.userMenuOpen()) {
      return;
    }
    const menuEl = this.userMenuRef()?.nativeElement;
    if (menuEl?.contains(event.target as Node)) {
      return;
    }
    this.userMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.userMenuOpen.set(false);
  }

  toggleMenu(): void {
    this.menuToggle.emit();
  }

  toggleUserMenu(event: Event): void {
    event.stopPropagation();
    this.userMenuOpen.update((open) => !open);
  }

  closeUserMenu(): void {
    this.userMenuOpen.set(false);
  }

  goToMyAccount(): void {
    this.closeUserMenu();
    void this.router.navigate(['/app/my-account']);
  }

  logout(): void {
    this.closeUserMenu();
    void this.confirmDialog.confirm('Cerrar sesión', '¿Desea salir del sistema?').then((confirmed) => {
      if (confirmed) {
        this.authService.logout().subscribe();
      }
    });
  }
}
