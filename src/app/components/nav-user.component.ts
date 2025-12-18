import { Component, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../core/services/auth.service';
import { SidebarService } from '../core/services/sidebar.service';
import {
  SidebarMenuComponent,
  SidebarMenuButtonComponent,
  SidebarMenuItemComponent,
} from './ui/sidebar.component';
import { AvatarComponent } from './ui/avatar.component';
import {
  IconChevronsUpDown,
  IconSettings,
  IconBell,
  IconLogOut,
} from './ui/icons.component';

export interface User {
  name: string;
  email: string;
  avatar?: string;
}

/**
 * NavUser - User profile dropdown
 * Angular version of agent-chat's nav-user.tsx
 */
@Component({
  selector: 'nav-user',
  standalone: true,
  imports: [
    CommonModule,
    SidebarMenuComponent,
    SidebarMenuButtonComponent,
    SidebarMenuItemComponent,
    AvatarComponent,
    IconChevronsUpDown,
    IconSettings,
    IconBell,
    IconLogOut,
  ],
  template: `
    <sidebar-menu>
      <sidebar-menu-item>
        <div class="relative" #dropdownContainer>
          <!-- Trigger Button -->
          <sidebar-menu-button
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer"
            (click)="toggleDropdown()"
          >
            <ui-avatar class="h-8 w-8 rounded-lg grayscale">
              @if (user().avatar; as avatar) {
                <img [src]="avatar" [alt]="user().name" />
              } @else {
                <div class="bg-muted flex h-full w-full items-center justify-center text-sm font-medium">
                  {{ getInitials(user().name) }}
                </div>
              }
            </ui-avatar>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">{{ user().name }}</span>
              <span class="text-muted-foreground truncate text-xs">{{ user().email }}</span>
            </div>
            <icon-chevrons-up-down class="ml-auto size-4" />
          </sidebar-menu-button>

          <!-- Dropdown Menu -->
          @if (isOpen()) {
            <div
              class="bg-popover text-popover-foreground absolute bottom-full left-0 z-50 mb-2 min-w-56 rounded-lg border p-1 shadow-md"
              [class.right-0]="!sidebarService.isMobile()"
              (click)="$event.stopPropagation()"
            >
              <!-- User Info Header -->
              <div class="p-0 font-normal">
                <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <ui-avatar class="h-8 w-8 rounded-lg">
                    @if (user().avatar; as avatar) {
                      <img [src]="avatar" [alt]="user().name" />
                    } @else {
                      <div class="bg-muted flex h-full w-full items-center justify-center text-sm">
                        {{ getInitials(user().name) }}
                      </div>
                    }
                  </ui-avatar>
                  <div class="grid flex-1 text-left text-sm leading-tight">
                    <span class="truncate font-medium">{{ user().name }}</span>
                    <span class="text-muted-foreground truncate text-xs">{{ user().email }}</span>
                  </div>
                </div>
              </div>

              <div class="bg-muted -mx-1 my-1 h-px"></div>

              <!-- Menu Items -->
              <button
                class="relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground"
                (click)="closeDropdown()"
              >
                <icon-settings [size]="16" />
                Settings
              </button>

              <button
                class="relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground"
                (click)="closeDropdown()"
              >
                <icon-bell [size]="16" />
                Notifications
              </button>

              <div class="bg-muted -mx-1 my-1 h-px"></div>

              <button
                class="relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground"
                (click)="logout()"
              >
                <icon-log-out [size]="16" />
                Log out
              </button>
            </div>
          }
        </div>
      </sidebar-menu-item>
    </sidebar-menu>
  `,
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class NavUserComponent {
  user = input.required<User>();

  protected sidebarService = inject(SidebarService);
  private authService = inject(AuthService);

  protected isOpen = signal(false);

  toggleDropdown() {
    this.isOpen.update(v => !v);
  }

  closeDropdown() {
    this.isOpen.set(false);
  }

  onDocumentClick(event: MouseEvent) {
    // Close dropdown when clicking outside
    this.isOpen.set(false);
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  logout() {
    // TODO: Implement logout method in AuthService
    // this.authService.logout();
    this.closeDropdown();
  }
}
