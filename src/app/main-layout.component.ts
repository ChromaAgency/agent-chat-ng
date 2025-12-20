import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { SiteHeader } from "./components/site-header.component";
import { PageSidebarComponent } from "./components/page-sidebar.component";

/**
 * MainLayout - Layout with sidebars and header
 * Angular version of agent-chat's sidebar_layout.tsx
 */
@Component({
  selector: 'main-layout',
  imports: [
    CommonModule,
    RouterOutlet,
    AppSidebarComponent,
    HlmSidebarImports,
    SiteHeader,
    PageSidebarComponent
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block [--header-height:--spacing(14)]',
  },
  template: `
    <site-header header/>
    <app-sidebar >
      <page-sidebar  />
      <main class="h-full w-full p-4" hlmSidebarInset>
          <router-outlet />
      </main>
    </app-sidebar>
  `,
})
export class MainLayoutComponent { }
