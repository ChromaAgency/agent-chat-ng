import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PageSidebarComponent } from '../../components/page-sidebar.component';
import { FlowService } from '../../core/services/flow.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'flow-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageSidebarComponent, NgIcon],
  providers: [provideIcons({ lucidePlus })],
  template: `
    <page-sidebar>
      <div pageSidebarHeader class="border-border border-b p-4">
        <h2 class="qa-sidebar-title">Flujos</h2>
        <input
          type="search"
          placeholder="Buscar flujos..."
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          class="qa-sidebar-search"
        />
      </div>

      <div pageSidebarContent class="p-2">
        @if (!workspaceId()) {
          <div class="text-muted-foreground flex items-center justify-center px-2 py-8 text-center text-sm">
            Selecciona un workspace para ver flujos
          </div>
        } @else if (isLoading()) {
          <div class="text-muted-foreground flex items-center justify-center py-8 text-sm">Cargando...</div>
        } @else if (isError()) {
          <div class="text-destructive flex items-center justify-center py-8 text-sm">Error al cargar</div>
        } @else if (filteredFlows().length === 0) {
          <div class="text-muted-foreground flex items-center justify-center py-8 text-sm">Sin flujos</div>
        } @else {
          @for (flow of filteredFlows(); track flow.id) {
            <a
              [routerLink]="['/app/flows', flow.id, 'edit']"
              routerLinkActive="bg-accent text-accent-foreground"
              class="qa-sidebar-item"
            >
              <div class="text-sm font-medium">{{ flow.name }}</div>
              @if (flow.description) {
                <div class="text-muted-foreground truncate text-xs">{{ flow.description }}</div>
              }
              <div class="mt-1">
                <span [class]="flow.isActive ? 'qa-status-online' : 'qa-status-idle'">
                  {{ flow.isActive ? 'published' : 'draft' }}
                </span>
              </div>
            </a>
          }
        }
      </div>

      <div pageSidebarFooter class="border-border border-t p-4">
        <a routerLink="/app/flows/new" class="qa-btn-primary w-full">
          <ng-icon name="lucidePlus" size="14" />
          Nuevo flujo
        </a>
      </div>
    </page-sidebar>
  `,
})
export class FlowSidebarComponent {
  private flowService = inject(FlowService);
  private workspaceService = inject(WorkspaceService);

  searchQuery = signal('');
  workspaceId = computed(() => this.workspaceService.activeWorkspaceId());

  flowQuery = injectQuery(() => ({
    queryKey: ['flows-sidebar', this.workspaceId()],
    enabled: !!this.workspaceId(),
    queryFn: () => lastValueFrom(this.flowService.getFlows()),
  }));

  flows = computed(() => this.flowQuery.data() || []);
  isLoading = computed(() => this.flowQuery.isLoading());
  isError = computed(() => this.flowQuery.error() !== null);

  filteredFlows = computed(() => {
    const flows = this.flows();
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return flows;
    return flows.filter(
      (f) =>
        f.name.toLowerCase().includes(query) ||
        (f.description || '').toLowerCase().includes(query)
    );
  });
}
