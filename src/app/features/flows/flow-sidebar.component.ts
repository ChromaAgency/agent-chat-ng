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
      <div pageSidebarHeader class="p-4 border-b">
        <h2 class="text-lg font-semibold mb-3">Flujos</h2>
        <input
          type="search"
          placeholder="Buscar flujos..."
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          class="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        />
      </div>

      <div pageSidebarContent class="p-2">
        @if (!workspaceId()) {
          <div class="flex items-center justify-center py-8 text-muted-foreground text-sm">
            <span>Selecciona un workspace para ver flujos</span>
          </div>
        } @else if (isLoading()) {
          <div class="flex items-center justify-center py-8">
            <span class="text-muted-foreground text-sm">Cargando flujos...</span>
          </div>
        } @else if (isError()) {
          <div class="flex items-center justify-center py-8 text-destructive text-sm">
            <span>Error al cargar flujos</span>
          </div>
        } @else if (filteredFlows().length === 0) {
          <div class="flex items-center justify-center py-8 text-muted-foreground text-sm">
            <span>No se encontraron flujos</span>
          </div>
        } @else {
          @for (flow of filteredFlows(); track flow.id) {
            <a
              [routerLink]="['/app/flows', flow.id, 'edit']"
              routerLinkActive="bg-accent"
              class="block p-3 rounded-md hover:bg-accent/50 transition-colors cursor-pointer"
            >
              <div class="font-medium text-sm">{{ flow.name }}</div>
              @if (flow.description) {
                <div class="text-xs text-muted-foreground truncate">{{ flow.description }}</div>
              }
              <div class="text-xs text-muted-foreground mt-1">
                {{ flow.isActive ? 'Activo' : 'Inactivo' }}
              </div>
            </a>
          }
        }
      </div>

      <div pageSidebarFooter class="p-4 border-t">
        <a
          routerLink="/app/flows/new"
          class="inline-flex w-full items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <ng-icon name="lucidePlus" size="14" />
          Nuevo Flujo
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
