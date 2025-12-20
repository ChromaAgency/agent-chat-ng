import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { SiteHeader } from "./components/site-header.component";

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
    SiteHeader
],	
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'block [--header-height:--spacing(14)]',
	},
  template: `
    <app-sidebar >
      <site-header header/>
      <main class="h-full w-full p-4" hlmSidebarInset>
          <router-outlet />
      </main>
    </app-sidebar>
  `,
})
export class MainLayoutComponent {}
