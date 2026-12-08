import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import {
  lucideCommand,
  lucideGauge,
  lucideMessageSquare,
  lucideFolderOpen,
  lucideSettings2,
  lucideSettings,
  lucideGitBranch,
  lucideMic,
} from '@ng-icons/lucide';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { AuthService } from '../core/services/auth.service';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [HlmSidebarImports, NgIcon, HlmAvatarImports, RouterLink, RouterLinkActive],
  providers: [
    provideIcons({
      lucideCommand,
      lucideGauge,
      lucideMessageSquare,
      lucideFolderOpen,
      lucideSettings2,
      lucideSettings,
      lucideGitBranch,
      lucideMic,
    }),
  ],
  template: `
    <div hlmSidebarWrapper class="flex-col">
      <ng-content select="[header]" />
      <div class="flex flex-1">
        <hlm-sidebar [sidebarContainerClass]="sidebarContainerClass()">
          <hlm-sidebar-header>
            <ul hlmSidebarMenu>
              <li hlmSidebarMenuItem>
                <a hlmSidebarMenuButton size="lg" routerLink="/app/dashboard">
                  <div
                    class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg"
                  >
                    <img src="qc-round-black.webp" alt="Quantum Agents" class="h-5 w-5 brightness-0 invert" />
                  </div>
                  <div class="grid flex-1 text-left text-sm leading-tight">
                    <span class="font-heading truncate font-semibold">Quantum Agents</span>
                    <span class="text-muted-foreground truncate text-xs">AI Operations</span>
                  </div>
                </a>
              </li>
            </ul>
          </hlm-sidebar-header>

          <hlm-sidebar-content>
            <ul hlmSidebarMenu class="gap-1">
              @for (item of navItems(); track item.url) {
                <li hlmSidebarMenuItem>
                  <a
                    hlmSidebarMenuButton
                    [routerLink]="item.url"
                    routerLinkActive="bg-muted text-primary font-semibold"
                  >
                    <ng-icon [name]="item.icon" class="text-base" />
                    <span>{{ item.title }}</span>
                  </a>
                </li>
              }
            </ul>
          </hlm-sidebar-content>

          <hlm-sidebar-footer>
            <ul hlmSidebarMenu>
              @if (currentUser(); as user) {
                <li hlmSidebarMenuItem>
                  <button hlmSidebarMenuButton class="w-full">
                    <div class="flex min-w-0 flex-1 items-center gap-2">
                      <hlm-avatar>
                        <img src="/assets/avatar.png" alt="" hlmAvatarImage />
                        <span class="text-sm font-medium" hlmAvatarFallback>
                          {{ user.email.charAt(0).toUpperCase() }}
                        </span>
                      </hlm-avatar>
                      <span class="truncate text-sm">{{ user.email }}</span>
                    </div>
                  </button>
                </li>
              }
            </ul>
          </hlm-sidebar-footer>
        </hlm-sidebar>
        <ng-content />
      </div>
    </div>
  `,
})
export class AppSidebarComponent {
  protected isScrolled = signal(false);
  protected sidebarContainerClass = computed(() => {
    const baseClass = 'transition-all duration-300 border-r border-sidebar-border';
    if (this.isScrolled()) {
      return `${baseClass} top-0 h-screen`;
    }
    return `${baseClass} top-[var(--header-height)] h-[calc(100svh-var(--header-height))]`;
  });

  @HostListener('window:scroll', [])
  onWindowScroll() {
    const scrollTop =
      window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    this.isScrolled.set(scrollTop > 10);
  }

  private authService = inject(AuthService);

  navItems = computed(() => [
    { title: 'Dashboard', url: '/app/dashboard', icon: 'lucideGauge' },
    { title: 'Workspaces', url: '/app/workspaces', icon: 'lucideCommand' },
    { title: 'Chats', url: '/app/chats', icon: 'lucideMessageSquare' },
    { title: 'Channels', url: '/app/channels', icon: 'lucideFolderOpen' },
    { title: 'Agentes', url: '/app/agents', icon: 'lucideSettings2' },
    { title: 'Voz', url: '/app/voice/conversations', icon: 'lucideMic' },
    { title: 'Tools', url: '/app/tools', icon: 'lucideSettings' },
    { title: 'Flujos', url: '/app/flows', icon: 'lucideGitBranch' },
  ]);

  currentUser = computed(() => {
    const token = this.authService.getAccessToken();
    if (!token) return null;
    return {
      name: 'Usuario Demo',
      email: 'usuario@quantumcorp.com',
      avatar: undefined,
    };
  });

}
