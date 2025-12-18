import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import {
  SidebarContainerComponent,
  SidebarContentComponent,
  SidebarFooterComponent,
  SidebarHeaderComponent,
  SidebarMenuComponent,
  SidebarMenuButtonComponent,
  SidebarMenuItemComponent,
} from './ui/sidebar.component';
import { NavMainComponent, type NavItem } from './nav-main.component';
import { NavUserComponent, type User } from './nav-user.component';

/**
 * AppSidebar - Main application sidebar
 * Angular version of agent-chat's app-sidebar.tsx
 */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    SidebarContainerComponent,
    SidebarContentComponent,
    SidebarFooterComponent,
    SidebarHeaderComponent,
    SidebarMenuComponent,
    SidebarMenuButtonComponent,
    SidebarMenuItemComponent,
    NavMainComponent,
    NavUserComponent,
  ],
  template: `
    <app-sidebar-container variant="sidebar" collapsible="icon">
      <!-- Header with Logo -->
      <sidebar-header>
        <sidebar-menu>
          <sidebar-menu-item>
            <sidebar-menu-button size="lg" [href]="'/dashboard'" class="gap-2">
              <div
                class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg"
              >
                <span class="text-lg font-bold">Q</span>
              </div>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-semibold">QuantumCorp</span>
                <span class="text-muted-foreground truncate text-xs">Agent Chat</span>
              </div>
            </sidebar-menu-button>
          </sidebar-menu-item>
        </sidebar-menu>
      </sidebar-header>

      <!-- Main Navigation -->
      <sidebar-content>
        <nav-main [items]="navItems()" />
      </sidebar-content>

      <!-- Footer with User Profile -->
      <sidebar-footer>
        @if (currentUser(); as user) {
          <nav-user [user]="user" />
        }
      </sidebar-footer>
    </app-sidebar-container>
  `,
})
export class AppSidebarComponent {
  private authService = inject(AuthService);

  navItems = computed<NavItem[]>(() => [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: 'dashboard',
    },
    {
      title: 'Chats',
      url: '/chats',
      icon: 'chats',
    },
    {
      title: 'Channels',
      url: '/channels',
      icon: 'channels',
    },
    {
      title: 'Agentes',
      url: '/agents',
      icon: 'agents',
    },
  ]);

  currentUser = computed<User | null>(() => {
    // TODO: Get user data from API
    const token = 'mock-token'; // this.authService.accessToken();
    if (!token) return null;

    // TODO: Fetch real user data from API
    // For now, return mock data
    return {
      name: 'Usuario Demo',
      email: 'usuario@quantumcorp.com',
      avatar: undefined,
    };
  });
}
