import { Component, HostListener, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TicketCreateModalComponent } from '../../pages/tickets/ticket-create-modal/ticket-create-modal.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent, TicketCreateModalComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent implements OnInit {
  sidebarCollapsed = signal(false);
  mobileSidebarOpen = signal(false);
  isTablet = signal(false);
  isMobile = signal(false);

  @HostListener('window:resize')
  onResize(): void {
    const width = window.innerWidth;
    this.isMobile.set(width < 768);
    this.isTablet.set(width >= 768 && width < 1200);
    if (width >= 1200) {
      this.mobileSidebarOpen.set(false);
      this.sidebarCollapsed.set(false);
    } else if (width >= 768) {
      this.sidebarCollapsed.set(true);
      this.mobileSidebarOpen.set(false);
    }
  }

  ngOnInit(): void {
    this.onResize();
  }

  toggleMenu(): void {
    if (this.isMobile()) {
      this.mobileSidebarOpen.update((v) => !v);
    } else {
      this.sidebarCollapsed.update((v) => !v);
    }
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }
}
