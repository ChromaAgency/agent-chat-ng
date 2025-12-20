import { Component, computed, HostListener, inject, signal } from '@angular/core';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import {  lucideCommand } from '@ng-icons/lucide';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { HlmIcon } from '@spartan-ng/helm/icon';
import { AuthService } from '../core/services/auth.service';
import { fromEvent } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-sidebar',
	imports: [HlmSidebarImports, NgIcon, ],
	providers: [provideIcons({ lucideCommand })],

  template: `
   <div hlmSidebarWrapper class="flex-col">
		<ng-content select="[header]" />
		<div class="flex flex-1">
			<hlm-sidebar [sidebarContainerClass]="sidebarContainerClass()">
				<hlm-sidebar-header>
					<ul hlmSidebarMenu>
							<li hlmSidebarMenuItem>
								<a hlmSidebarMenuButton size="lg" href="#">
									<div
										class="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg"
									>
										<ng-icon name="lucideCommand" class="text-base" />
									</div>
									<div class="grid flex-1 text-left text-sm leading-tight">
										<span class="truncate font-medium">Acme Inc</span>
										<span class="truncate text-xs">Enterprise</span>
									</div>
								</a>
							</li>
						</ul>
					</hlm-sidebar-header>

					<hlm-sidebar-content>
						
					</hlm-sidebar-content>
					<hlm-sidebar-footer>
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
    const baseClass = 'transition-all duration-300';
    if (this.isScrolled()) {
      return `${baseClass} top-0 h-screen`;
    }
    return `${baseClass} top-[var(--header-height)] h-[calc(100svh-var(--header-height))]`;
  });

  @HostListener('window:scroll', [])
  onWindowScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    this.isScrolled.set(scrollTop > 0);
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

  currentUser = computed<any>(() => {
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
