import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { HlmButton } from '@spartan-ng/helm/button';
import { ToolService } from '../../core/services/tool.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { Tool } from '../../models/tool.types';

@Component({
  selector: 'app-tool-list',
  standalone: true,
  imports: [CommonModule, RouterLink, HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <h1 class="qa-title">Tools</h1>
          <p class="qa-subtitle">Funciones que los agentes pueden invocar</p>
        </div>
        @if (canWrite()) {
          <a routerLink="/app/tools/new" class="qa-btn-primary">+ Nueva tool</a>
        }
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
      } @else {
        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          @for (tool of tools(); track tool.id) {
            <article class="qa-card flex flex-col">
              <div class="mb-3 flex items-start justify-between gap-3">
                <h2 class="font-heading line-clamp-2 text-lg font-semibold tracking-tight">{{ tool.name }}</h2>
                <span class="qa-chip-muted">#{{ tool.id }}</span>
              </div>

              <span class="qa-chip mb-2 w-fit">{{ tool.integration || 'custom' }}</span>

              <p class="text-muted-foreground mb-4 line-clamp-3 text-sm">
                {{ tool.description || 'Sin descripcion' }}
              </p>

              <details class="border-border bg-muted/30 mb-4 rounded-md border p-2 text-xs">
                <summary class="cursor-pointer font-medium">Parameters</summary>
                <pre class="mt-2 overflow-auto whitespace-pre-wrap">{{ formatParameters(tool.parameters) }}</pre>
              </details>

              @if (canWrite()) {
                <div class="border-border mt-auto flex gap-2 border-t pt-3">
                  <a class="qa-btn-secondary h-8 flex-1" [routerLink]="['/app/tools', tool.id, 'edit']">Editar</a>
                  <button hlmBtn variant="destructive" (click)="confirmDelete(tool)">Eliminar</button>
                </div>
              }
            </article>
          }
        </div>
      }
    </section>

    @if (toolToDelete()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" (click)="cancelDelete()">
        <div class="w-full max-w-md rounded-lg border bg-card p-6 shadow-lg" (click)="$event.stopPropagation()">
          <h3 class="mb-3 text-lg font-semibold">Eliminar tool</h3>
          <p class="text-sm text-muted-foreground">
            Esta accion eliminara <strong class="text-foreground">{{ toolToDelete()?.name }}</strong> de forma permanente.
          </p>

          @if (deleteErrorMessage()) {
            <p class="mt-3 rounded border bg-destructive/10 p-2 text-sm text-destructive">{{ deleteErrorMessage() }}</p>
          }

          <div class="mt-5 flex gap-2">
            <button
              type="button"
              class="inline-flex h-9 flex-1 items-center justify-center rounded-md border border-input bg-background px-3 text-sm hover:bg-accent hover:text-accent-foreground"
              (click)="cancelDelete()"
            >
              Cancelar
            </button>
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
    if (!tool) {
      return;
    }

    this.deleteMutation.mutate(tool.id);
  }

  formatParameters(parameters: Record<string, unknown>): string {
    return JSON.stringify(parameters ?? {}, null, 2);
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail = error.error?.detail;
      if (typeof detail === 'string') {
        return detail;
      }

      if (error.message) {
        return error.message;
      }
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No se pudo completar la operacion.';
  }
}
