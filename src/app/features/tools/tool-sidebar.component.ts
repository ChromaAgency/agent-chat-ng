import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { PageSidebarComponent } from '../../components/page-sidebar.component';
import { ToolService } from '../../core/services/tool.service';
import { WorkspaceService } from '../../core/services/workspace.service';

@Component({
  selector: 'tool-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageSidebarComponent, NgIcon],
  providers: [provideIcons({ lucidePlus })],
  template: `
    <page-sidebar>
      <div pageSidebarHeader class="border-border border-b p-4">
        <h2 class="qa-sidebar-title">Tools</h2>
        <input
          type="search"
          placeholder="Buscar tools..."
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          class="qa-sidebar-search"
        />
      </div>

      <div pageSidebarContent class="p-2">
        @if (!workspaceId()) {
          <div class="text-muted-foreground flex items-center justify-center px-2 py-8 text-center text-sm">
            Selecciona un workspace para ver tools
          </div>
        } @else if (isLoading()) {
          <div class="text-muted-foreground flex items-center justify-center py-8 text-sm">Cargando...</div>
        } @else if (isError()) {
          <div class="text-destructive flex items-center justify-center py-8 text-sm">Error al cargar</div>
        } @else if (filteredTools().length === 0) {
          <div class="text-muted-foreground flex items-center justify-center py-8 text-sm">Sin tools</div>
        } @else {
          @for (tool of filteredTools(); track tool.id) {
            <a
              [routerLink]="['/app/tools', tool.id, 'edit']"
              routerLinkActive="bg-accent text-accent-foreground"
              class="qa-sidebar-item"
            >
              <div class="font-medium">{{ tool.name }}</div>
              @if (tool.description) {
                <div class="text-muted-foreground line-clamp-2 text-sm">{{ tool.description }}</div>
              }
              @if (tool.integration) {
                <div class="text-primary mt-1 text-xs font-medium">{{ tool.integration }}</div>
              }
            </a>
          }
        }
      </div>

      <div pageSidebarFooter class="border-border border-t p-4">
        @if (canWrite()) {
          <a routerLink="/app/tools/new" class="qa-btn-primary w-full">
            <ng-icon name="lucidePlus" size="14" />
            Nueva tool
          </a>
        } @else {
          <p class="text-muted-foreground text-center text-xs">Rol viewer: solo lectura</p>
        }
      </div>
    </page-sidebar>
  `,
})
export class ToolSidebarComponent {
  private readonly toolService = inject(ToolService);
  private readonly workspaceService = inject(WorkspaceService);

  readonly searchQuery = signal('');
  readonly workspaceId = computed(() => this.workspaceService.activeWorkspaceId());
  readonly canWrite = computed(() => this.workspaceService.activeWorkspace()?.role !== 'viewer');

  readonly toolsQuery = injectQuery(() => ({
    queryKey: ['tools-sidebar', this.workspaceId()],
    enabled: !!this.workspaceId(),
    queryFn: () => lastValueFrom(this.toolService.getTools()),
  }));

  readonly tools = computed(() => this.toolsQuery.data() || []);
  readonly isLoading = computed(() => this.toolsQuery.isLoading());
  readonly isError = computed(() => this.toolsQuery.error() !== null);

  readonly filteredTools = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const tools = this.tools();

    if (!query) {
      return tools;
    }

    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(query) ||
        tool.description.toLowerCase().includes(query) ||
        (tool.integration?.toLowerCase().includes(query) ?? false)
    );
  });
}
