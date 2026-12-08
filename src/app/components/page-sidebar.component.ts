import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Contextual list rail for agents/channels/chats/tools/flows.
 * Plain flex column (not a second Spartan sidebar) so it sits flush under the top header.
 */
@Component({
  selector: 'page-sidebar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside
      class="border-border bg-card flex h-full w-64 shrink-0 flex-col overflow-hidden border-r"
    >
      <div class="border-border shrink-0 border-b">
        <ng-content select="[pageSidebarHeader]" />
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto">
        <ng-content select="[pageSidebarContent]" />
      </div>
      <div class="border-border shrink-0 border-t">
        <ng-content select="[pageSidebarFooter]" />
      </div>
    </aside>
  `,
})
export class PageSidebarComponent {}
