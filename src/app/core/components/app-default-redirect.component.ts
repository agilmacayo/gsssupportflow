import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { PermissionService } from '../services/permission.service';

@Component({
  selector: 'app-default-redirect',
  standalone: true,
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppDefaultRedirectComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly sessionService = inject(SessionService);
  private readonly permissionService = inject(PermissionService);

  ngOnInit(): void {
    void this.router.navigateByUrl(this.resolveTarget(), { replaceUrl: true });
  }

  private resolveTarget(): string {
    if (this.sessionService.isEndUser()) {
      return '/app/tickets/my';
    }
    if (this.permissionService.hasPermission('Dashboard.View')) {
      return '/app/dashboard';
    }
    if (this.permissionService.hasPermission('Tickets.View')) {
      return '/app/tickets/my';
    }
    if (this.permissionService.hasPermission('Projects.View')) {
      return '/app/projects';
    }
    if (this.permissionService.hasPermission('Users.View')) {
      return '/app/users';
    }
    if (this.permissionService.hasPermission('Organization.View')) {
      return '/app/organization';
    }
    return '/login';
  }
}
