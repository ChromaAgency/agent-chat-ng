import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { ToolService } from '../../core/services/tool.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { Tool } from '../../models/tool.types';

@Component({
  selector: 'app-tool-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, HlmButton, NgIcon],
  providers: [provideIcons({ lucideSearch })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <h1 class="qa-title">Tools</h1>
          <p class="qa-subtitle">Funciones que los agentes pueden invocar</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative w-56 sm:w-64">
            <ng-icon
              name="lucideSearch"
              size="16"
              class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            />
            <input
              type="search"
              class="qa-input pl-9"
              placeholder="Buscar tools..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />
          </div>
          @if (canWrite()) {
            <a routerLink="/app/tools/new" class="qa-btn-primary shrink-0">+ Nueva tool</a>
          }
        </div>
      </header>

      @if (isLoading()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Cargando tools...</p>
        </div>
      } @else if (errorMessage()) {
        <div class="qa-error">
          <p class="font-heading font-semibold">Error al cargar tools</p>
          <p class="mt-1 text-sm">{{ errorMessage() }}</p>
          <button class="qa-btn-primary mt-3" (click)="refresh()">Reintentar</button>
        </div>
      } @else if (tools().length === 0) {
        <div class="qa-empty">
          <p class="text-muted-foreground text-sm">No hay tools creadas en este workspace.</p>
          @if (canWrite()) {
            <a routerLink="/app/tools/new" class="qa-btn-primary mt-4">Crear primera tool</a>
          }
        </div>
      } @else if (filteredTools().length === 0) {
        <div class="qa-empty">
          <p class="text-muted-foreground text-sm">Ninguna tool coincide con “{{ searchQuery() }}”.</p>
        </div>
      } @else {
        <section class="qa-table-wrap">
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-border bg-muted/50 border-b">
                  <th class="text-muted-foreground px-6 py-3 text-xs font-semibold">Nombre</th>
                  <th class="text-muted-foreground px-6 py-3 text-xs font-semibold">Tipo</th>
                  <th class="text-muted-foreground hidden px-6 py-3 text-xs font-semibold md:table-cell">
                    Descripción
                  </th>
                  <th class="text-muted-foreground px-6 py-3 text-xs font-semibold">Estado</th>
                  <th class="text-muted-foreground px-6 py-3 text-right text-xs font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-border divide-y">
                @for (tool of filteredTools(); track tool.id) {
                  <tr class="hover:bg-muted/40 transition-colors">
                    <td class="px-6 py-4">
                      <div class="font-heading text-sm font-semibold whitespace-nowrap text-[var(--qa-navy-ink)]">
                        {{ tool.name }}
                      </div>
                      <div class="text-muted-foreground mt-0.5 text-[11px] tabular-nums">#{{ tool.id }}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      <span class="qa-chip-muted border-border border">{{ tool.integration || 'custom' }}</span>
                    </td>
                    <td class="text-muted-foreground hidden max-w-sm truncate px-6 py-4 text-[13px] md:table-cell">
                      {{ tool.description || '—' }}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      <span class="qa-status-online">
                        <span class="bg-primary size-1.5 rounded-full"></span>
                        active
                      </span>
                    </td>
                    <td class="px-6 py-4 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-2">
                        <a
                          class="qa-btn-secondary h-8 px-3 text-xs"
                          [routerLink]="['/app/tools', tool.id, 'edit']"
                        >
                          Editar
                        </a>
                        @if (canWrite()) {
                          <button
                            type="button"
                            class="text-destructive hover:bg-destructive/10 h-8 rounded-xl px-2 text-xs font-semibold"
                            (click)="confirmDelete(tool)"
                          >
                            Eliminar
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </section>

    @if (toolToDelete()) {
      <div
        class="bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
        (click)="cancelDelete()"
      >
        <div class="border-border bg-card w-full max-w-md rounded-xl border p-6" (click)="$event.stopPropagation()">
          <h3 class="font-heading mb-3 text-lg font-semibold text-[var(--qa-navy-ink)]">Eliminar tool</h3>
          <p class="text-muted-foreground text-sm">
            Esta acción eliminará <strong class="text-foreground">{{ toolToDelete()?.name }}</strong> de forma permanente.
          </p>
          @if (deleteErrorMessage()) {
            <p class="border-destructive/30 bg-destructive/10 text-destructive mt-3 rounded-xl border p-2 text-sm">
              {{ deleteErrorMessage() }}
            </p>
          }
          <div class="mt-5 flex gap-2">
            <button type="button" class="qa-btn-secondary flex-1" (click)="cancelDelete()">Cancelar</button>
            <button hlmBtn variant="destructive" [disabled]="isDeleting()" (click)="deleteTool()">
              {{ isDeleting() ? 'Eliminando...' : 'Eliminar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ToolListComponent {
  private readonly toolService = inject(ToolService);
  private readonly workspaceService = inject(WorkspaceService);

  readonly searchQuery = signal('');
  readonly toolToDelete = signal<Tool | null>(null);
  readonly deleteErrorMessage = signal<string | null>(null);

  readonly canWrite = computed(() => this.workspaceService.activeWorkspace()?.role !== 'viewer');

  readonly toolsQuery = injectQuery(() => ({
    queryKey: ['tools'],
    queryFn: () => lastValueFrom(this.toolService.getTools()),
  }));

  readonly deleteMutation = injectMutation(() => ({
    mutationFn: async (toolId: number) => lastValueFrom(this.toolService.deleteTool(toolId)),
    onSuccess: () => {
      this.toolToDelete.set(null);
      this.deleteErrorMessage.set(null);
      this.toolsQuery.refetch();
    },
    onError: (error) => {
      this.deleteErrorMessage.set(this.getErrorMessage(error));
    },
  }));

  readonly tools = computed(() => this.toolsQuery.data() || []);
  readonly isLoading = computed(() => this.toolsQuery.isLoading());
  readonly isDeleting = computed(() => this.deleteMutation.isPending());
  readonly errorMessage = computed(() => {
    const error = this.toolsQuery.error();
    return error ? this.getErrorMessage(error) : null;
  });

  readonly filteredTools = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const tools = this.tools();
    if (!query) return tools;
    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(query) ||
        (tool.description || '').toLowerCase().includes(query) ||
        (tool.integration || '').toLowerCase().includes(query),
    );
  });

  refresh(): void {
    this.toolsQuery.refetch();
  }

  confirmDelete(tool: Tool): void {
    this.deleteErrorMessage.set(null);
    this.toolToDelete.set(tool);
  }

  cancelDelete(): void {
    this.deleteErrorMessage.set(null);
    this.toolToDelete.set(null);
  }

  deleteTool(): void {
    const tool = this.toolToDelete();
    if (!tool) return;
    this.deleteMutation.mutate(tool.id);
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail = error.error?.detail;
      if (typeof detail === 'string') return detail;
      if (error.message) return error.message;
    }
    if (error instanceof Error) return error.message;
    return 'No se pudo completar la operación.';
  }
}
