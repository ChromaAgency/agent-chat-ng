import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import {  lucideCommand, lucideGauge, lucideMessageSquare, lucideFolderOpen, lucideSettings2, lucideSettings, lucideCircleHelp, lucideSearch, lucideGitBranch } from '@ng-icons/lucide';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { AuthService } from '../core/services/auth.service';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { BreadcrumbsService } from '../core/services/breadcrumbs.service';
import { RouterLink } from "@angular/router";
import { lastValueFrom } from 'rxjs';


@Component({
  selector: 'app-sidebar',
  imports: [HlmSidebarImports, NgIcon, HlmAvatarImports, RouterLink],
  providers: [provideIcons({ 
    lucideCommand, 
    lucideGauge, 
    lucideMessageSquare, 
    lucideFolderOpen, 
    lucideSettings2,
    lucideSettings,
    lucideCircleHelp,
    lucideSearch,
    lucideGitBranch
  })],

  template: `
   <div hlmSidebarWrapper class="flex-col">
    <ng-content select="[header]" />
    <div class="flex flex-1">
      <hlm-sidebar [sidebarContainerClass]="sidebarContainerClass()">
        <hlm-sidebar-header>
          <ul hlmSidebarMenu>
              <li hlmSidebarMenuItem>
                <a hlmSidebarMenuButton size="lg" routerLink="#">
                  <div
                    class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg"
                  >
                    <img src="qc-round-black.webp" alt="Quantum Corp Logo" class="h-5 w-5" />
                  </div>
                  <div class="grid flex-1 text-left text-sm leading-tight">
                    <span class="truncate font-medium">Quantum Agent Chat</span>
                    <span class="truncate text-xs">Enterprise</span>
                  </div>
                </a>
              </li>
            </ul>
          </hlm-sidebar-header>

          <hlm-sidebar-content>
            <ul hlmSidebarMenu class="gap-2">
              @for (item of navItems(); track item.url) {
                <li hlmSidebarMenuItem>
                  <a hlmSidebarMenuButton [routerLink]="item.url" (click)="onNavItemClick(item.title, item.url, $event)">
                    <ng-icon [name]="item.icon" class="text-base" />
                    <span>{{ item.title }}</span>
                  </a>
                </li>
              }
            </ul>
          </hlm-sidebar-content>
          <hlm-sidebar-footer>
            <ul hlmSidebarMenu class="gap-2">
              @for (item of footerItems; track item.url) {
                <li hlmSidebarMenuItem>
                  <a hlmSidebarMenuButton [routerLink]="item.url">
                    <ng-icon [name]="item.icon" class="text-base" />
                    <span>{{ item.title }}</span>
                  </a>
                </li>
              }
              @if (currentUser(); as user) {
                <li hlmSidebarMenuItem>
                  <button hlmSidebarMenuButton class="w-full">
                    <div class="flex items-center gap-2 flex-1">
                      <hlm-avatar>
                        <img src='/assets/avatar.png' alt='spartan logo. Resembling a spartanic shield' hlmAvatarImage />

                        <span class="text-sm font-medium" hlmAvatarFallback>{{ user.email.charAt(0).toUpperCase() }}</span>
                      </hlm-avatar>
                      <span class="truncate text-sm">{{ user.email }}</span>
                    </div>
                    <span class="text-base">⋮</span>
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
  private breadcrumbService = inject(BreadcrumbsService);
  protected isScrolled = signal(false);
  protected sidebarContainerClass = computed(() => {
    const baseClass = 'transition-all duration-300';
    if (this.isScrolled()) {
      return `${baseClass} top-0 h-screen`;
    }
    return `${baseClass} top-[var(--header-height)] h-[calc(100svh-var(--header-height))]`;
  });

  @HostListener('window:scroll', [])
  onWindowScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    this.isScrolled.set(scrollTop > 10);
  }


  protected readonly _items = [
    {
      title: 'Home',
      url: '#',
      icon: 'lucideHouse',
    },
    {
      title: 'Inbox',
      url: '#',
      icon: 'lucideInbox',
    },
    {
      title: 'Calendar',
      url: '#',
      icon: 'lucideCalendar',
    },
    {
      title: 'Search',
      url: '#',
      icon: 'lucideSearch',
    },
    {
      title: 'Settings',
      url: '#',
      icon: 'lucideSettings',
    },
  ];

  private authService = inject(AuthService);

  navItems = computed<any[]>(() => [
    {
      title: 'Dashboard',
      url: '/app/dashboard',
      icon: 'lucideGauge',
    },
    {
      title: 'Workspaces',
      url: '/app/workspaces',
      icon: 'lucideCommand',
    },
    {
      title: 'Chats',
      url: '/app/chats',
      icon: 'lucideMessageSquare',
    },
    {
      title: 'Channels',
      url: '/app/channels',
      icon: 'lucideFolderOpen',
    },
    {
      title: 'Agentes',
      url: '/app/agents',
      icon: 'lucideSettings2',
    },
    {
      title: 'Flujos',
      url: '/app/flows',
      icon: 'lucideGitBranch',
    },
  ]);

  footerItems = [
    {
      title: 'Settings',
      url: '#',
      icon: 'lucideSettings',
    },
    {
      title: 'Get Help',
      url: '#',
      icon: 'lucideCircleHelp',
    },
    {
      title: 'Search',
      url: '#',
      icon: 'lucideSearch',
    },
  ];

  currentUser = computed<any>(() => {
    // TODO: Get user data from API
    const token = this.authService.getAccessToken();
    if (!token) return null;

    // TODO: Fetch real user data from API
    // For now, return mock data
    return {
      name: 'Usuario Demo',
      email: 'usuario@quantumcorp.com',
      avatar: undefined,
    };
  });

  onNavItemClick(label: string, url: string, event: Event) {
    this.breadcrumbService.addBreadcrumb({ label, url });
  }
}
