import { Component, EventEmitter, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideBell, LucideMail, LucideMenu, LucideSearch } from '@lucide/angular';
import { BreadcrumbService } from '../../core/services/breadcrumb.service';
import { SessionService } from '../../core/auth/session.service';
import { roleNameLabelEs, userDisplayNameEs } from '../../shared/utils/display-labels';
import { NotificationPanelComponent } from '../../shared/components/notification-panel/notification-panel.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    LucideMenu,
    LucideSearch,
    LucideMail,
    NotificationPanelComponent,
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  readonly sessionService = inject(SessionService);
  readonly breadcrumbService = inject(BreadcrumbService);
  readonly userDisplayName = userDisplayNameEs;
  readonly roleDisplayName = roleNameLabelEs;

  @Output() menuToggle = new EventEmitter<void>();

  searchQuery = '';

  toggleMenu(): void {
    this.menuToggle.emit();
  }
}
