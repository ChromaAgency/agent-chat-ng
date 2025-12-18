import { Component, inject, input } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  SidebarGroupComponent,
  SidebarGroupContentComponent,
  SidebarMenuComponent,
  SidebarMenuButtonComponent,
  SidebarMenuItemComponent,
} from './ui/sidebar.component';
import {
  IconLayoutDashboard,
  IconMessageSquare,
  IconHash,
  IconUsers,
} from './ui/icons.component';

export interface NavItem {
  title: string;
  url: string;
  icon?: any; // Icon component type
}

/**
 * NavMain - Main navigation menu
 * Angular version of agent-chat's nav-main.tsx
 */
@Component({
  selector: 'nav-main',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    SidebarGroupComponent,
    SidebarGroupContentComponent,
    SidebarMenuComponent,
    SidebarMenuButtonComponent,
    SidebarMenuItemComponent,
    IconLayoutDashboard,
    IconMessageSquare,
    IconHash,
    IconUsers,
  ],
  template: `
    <sidebar-group>
      <sidebar-group-content class="flex flex-col gap-2">
        <sidebar-menu>
          @for (item of items(); track item.title) {
            <sidebar-menu-item>
              <sidebar-menu-button
                [href]="item.url"
                [isActive]="isActive(item.url)"
              >
                @switch (item.icon) {
                  @case ('dashboard') {
                    <icon-layout-dashboard />
                  }
                  @case ('chats') {
                    <icon-message-square />
                  }
                  @case ('channels') {
                    <icon-hash />
                  }
                  @case ('agents') {
                    <icon-users />
                  }
                }
                <span>{{ item.title }}</span>
              </sidebar-menu-button>
            </sidebar-menu-item>
          }
        </sidebar-menu>
      </sidebar-group-content>
    </sidebar-group>
  `,
})
export class NavMainComponent {
  items = input<NavItem[]>([]);

  private router = inject(Router);

  isActive(url: string): boolean {
    const currentPath = this.router.url.split('/')[1];
    const itemPath = url.split('/')[1];
    return `/${currentPath}` === url || currentPath === itemPath;
  }
}
