import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SidebarProviderComponent, SidebarInsetComponent } from './components/ui/sidebar.component';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { PageSidebarComponent } from './components/page-sidebar.component';
import { SiteHeaderComponent } from './components/site-header.component';

/**
 * MainLayout - Layout with sidebars and header
 * Angular version of agent-chat's sidebar_layout.tsx
 */
@Component({
  selector: 'main-layout',
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarProviderComponent,
    SidebarInsetComponent,
    AppSidebarComponent,
    PageSidebarComponent,
    SiteHeaderComponent,
  ],
  template: `
    <!-- <sidebar-provider> -->
      <!-- <app-sidebar /> -->

      <!-- <page-sidebar /> -->

      <site-header>Agent Chat</site-header>
      <main class="h-full w-full p-4">
        <router-outlet />
      </main>
      <!-- <sidebar-inset>
      </sidebar-inset> -->
    <!-- </sidebar-provider> -->
  `,
})
export class MainLayoutComponent {}
