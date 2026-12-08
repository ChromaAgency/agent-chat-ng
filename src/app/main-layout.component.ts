import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppSidebarComponent } from './components/app-sidebar.component';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { SiteHeader } from './components/site-header.component';
import { PageSidebarService } from './core/services/page-sidebar.service';

/**
 * MainLayout - Stitch shell: full-height left rail + header only over content column.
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
    class: 'block h-svh overflow-hidden [--header-height:--spacing(14)]',
  },
  template: `
    <div hlmSidebarWrapper class="h-svh overflow-hidden">
      <app-sidebar />
      <div class="flex min-w-0 flex-1 flex-col overflow-hidden">
        <site-header />
        <div class="flex min-h-0 flex-1 overflow-hidden">
          @if (contentComponent()) {
            <ng-container [ngComponentOutlet]="contentComponent()" />
          }
          <main [class]="insetMainClasses()">
            <router-outlet />
          </main>
        </div>
      </div>
    </div>
  `,
})
export class MainLayoutComponent {
  private pageSidebarService = inject(PageSidebarService);
  private router = inject(Router);

  contentComponent = computed(() => this.pageSidebarService.content());

  private isFullBleedRoute(): boolean {
    const cleanUrl = this.router.url.split('?')[0];
    return (
      /^\/app\/flows\/(new|\d+\/edit)$/.test(cleanUrl) ||
      /^\/app\/flows\/\d+\/sessions$/.test(cleanUrl) ||
      /^\/app\/chats\/[^/]+\/[^/]+$/.test(cleanUrl)
    );
  }

  insetMainClasses(): string {
    return this.isFullBleedRoute()
      ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden p-0'
      : 'qa-ops-canvas min-h-0 w-full flex-1 overflow-auto p-6';
  }
}
