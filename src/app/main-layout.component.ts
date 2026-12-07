import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { SiteHeader } from "./components/site-header.component";
import { PageSidebarService } from './core/services/page-sidebar.service';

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
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block [--header-height:--spacing(14)]',
  },
  template: `
    <site-header header/>
    <app-sidebar >
      @if (contentComponent()) {

        <ng-container [ngComponentOutlet]="contentComponent()" />
      }
      <main [class]="insetMainClasses()" hlmSidebarInset>
        <router-outlet />
      </main>
    </app-sidebar>
  `,
})
export class MainLayoutComponent { 
  private pageSidebarService = inject(PageSidebarService);
  private router = inject(Router);

  contentComponent = computed(() => this.pageSidebarService.content());
  private isFlowBuilderRoute(): boolean {
    const cleanUrl = this.router.url.split('?')[0];
    return /^\/app\/flows\/(new|\d+\/edit)$/.test(cleanUrl);
  }

  insetMainClasses(): string {
    return this.isFlowBuilderRoute()
      ? 'w-full h-[calc(100svh-var(--header-height))] min-h-0 p-0 overflow-hidden'
      : 'qa-ops-canvas h-full w-full overflow-auto p-6';
  }

}
