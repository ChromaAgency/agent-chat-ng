import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarTriggerComponent } from './ui/sidebar.component';
import { SeparatorComponent } from './ui/separator.component';

/**
 * SiteHeader - Header with sidebar trigger
 * Angular version of agent-chat's site-header.tsx
 */
@Component({
  selector: 'site-header',
  standalone: true,
  imports: [CommonModule, SidebarTriggerComponent, SeparatorComponent],
  template: `
    <header class="bg-background sticky top-0 z-10 flex h-14 items-center gap-2 border-b px-4">
      <sidebar-trigger />
      <ui-separator orientation="vertical" class="mr-2 h-4" />
      <div class="flex flex-1 items-center gap-2">
        <h1 class="text-lg font-semibold">
          <ng-content />
        </h1>
      </div>
    </header>
  `,
})
export class SiteHeaderComponent {}
