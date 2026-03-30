import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ChannelService } from '../../core/services/channel.service';
import type { Channel } from '../../models/channel.types';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HlmButton } from '@spartan-ng/helm/button';

/**
 * ChannelListComponent - Lista de canales
 * 
 * Equivalente a agent-chat/src/app/(protected)/channels/page.tsx
 * Muestra todos los canales disponibles con opción de crear nuevos
 */
@Component({
  selector: 'app-channel-list',
  standalone: true,
  imports: [CommonModule, RouterLink, HlmButton],
  template: `
    <!-- Estado de carga -->
    @if (isLoading()) {
      <div class="flex h-full items-center justify-center">
        <div class="text-center">
          <div class="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p class="text-muted-foreground">Cargando canales...</p>
        </div>
      </div>
    }

    <!-- Estado de error -->
    @else if (error()) {
      <div class="flex h-full items-center justify-center p-4">
        <div class="bg-destructive/10 text-destructive max-w-md rounded-lg border p-6">
          <h3 class="mb-2 text-lg font-semibold">Error al cargar canales</h3>
          <p class="text-muted-foreground mb-4">{{ error()?.message || 'Error al obtener canales' }}</p>
          <button 
            class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
            (click)="refresh()"
          >
            Reintentar
          </button>
        </div>
      </div>
    }

    <!-- Lista de canales -->
    @else {
      @if (channels().length === 0) {
        <div class="flex h-full items-center justify-center">
          <div class="text-center">
            <p class="text-muted-foreground mb-4">No hay canales configurados</p>
            <a 
              routerLink="/app/channels/new" 
              class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
            >
              Crear tu primer canal
            </a>
          </div>
        </div>
      } @else {
        <div class="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (channel of channels(); track channel.id) {
            <div class="border-border bg-card hover:shadow-md rounded-lg border p-6 transition-shadow">
              <div class="mb-4 flex items-start justify-between">
                <div class="flex-1">
                  <h3 class="text-lg font-semibold">{{ channel.name }}</h3>
                  <div class="mt-2 flex flex-wrap gap-2">
                    <span class="bg-secondary text-secondary-foreground inline-flex items-center rounded-md px-2 py-1 text-xs">
                      {{ channel.channelType }}
                    </span>
                    @if (channel.channelIntegration) {
                      <span class="bg-primary/10 text-primary inline-flex items-center rounded-md px-2 py-1 text-xs">
                        {{ channel.channelIntegration }}
                      </span>
                    }
                  </div>
                </div>
              </div>

              @if (channel.description) {
                <p class="text-muted-foreground mb-4 text-sm">
                  {{ channel.description }}
                </p>
              }

              <div class="mb-4 space-y-2 text-sm">
                @if (channel.externalId) {
                  <div>
                    <span class="text-muted-foreground">ID Externo:</span>
                    <span class="ml-2 font-mono text-xs">{{ truncateId(channel.externalId) }}</span>
                  </div>
                }
                @if (channel.agent != null && channel.agent !== '') {
                  <div>
                    <span class="text-muted-foreground">Agente:</span>
                    <span class="ml-2">ID {{ channel.agent }}</span>
                  </div>
                }
                @if (channel.flow != null) {
                  <div>
                    <span class="text-muted-foreground">Flow:</span>
                    <span class="ml-2">ID {{ channel.flow }}</span>
                  </div>
                }
              </div>

              <div class="flex gap-2 pt-4 border-t border-border">
                <a 
                  [routerLink]="['/app/channels', channel.id, 'edit']" 
                  class="inline-flex h-8 flex-1 items-center justify-center rounded-md border border-input bg-background px-3 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  Editar
                </a>
                <button 
                  hlmBtn variant="destructive"
                  (click)="confirmDelete(channel)"
                >
                  Eliminar
                </button>
              </div>
            </div>
          }
        </div>
      }
    }

    <!-- Modal de confirmación de eliminación -->
    @if (channelToDelete()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" (click)="cancelDelete()">
        <div class="bg-card border-border w-full max-w-md rounded-lg border p-6 shadow-lg" (click)="$event.stopPropagation()">
          <h3 class="mb-4 text-lg font-semibold">Confirmar Eliminación</h3>
          <p class="text-muted-foreground mb-2">
            ¿Estás seguro de que deseas eliminar el canal
            <strong class="text-foreground">{{ channelToDelete()?.name }}</strong>?
          </p>
          <p class="text-destructive mb-6 text-sm">Esta acción no se puede deshacer.</p>
          <div class="flex gap-3">
            <button 
              class="inline-flex h-9 flex-1 items-center justify-center rounded-md border border-input bg-background px-4 text-sm hover:bg-accent hover:text-accent-foreground" 
              (click)="cancelDelete()"
            >
              Cancelar
            </button>
            <button 
              hlmBtn variant="destructive"
              (click)="deleteChannel()"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ChannelListComponent {
  private readonly channelService = inject(ChannelService);
  private channelQuery = injectQuery(() => ({
    queryKey: ['channels'],
    queryFn: () => this.channelService.getAll(),
  }));

  /** Estado de carga */
  isLoading = computed(() => this.channelQuery.isLoading());
  
  /** Error si ocurrió */
  error = computed(() => this.channelQuery.error());
  
  /** Lista de canales */
  channels = computed(() => this.channelQuery.data() ?? []);

  /** Canal pendiente de eliminar */
  channelToDelete = signal<Channel | null>(null);

  /** Refresca la lista de canales */
  refresh(): void {
    this.channelQuery.refetch();
  }

  /** Trunca IDs largos para mostrar */
  truncateId(id: string, maxLength: number = 20): string {
    return id.length > maxLength ? `${id.substring(0, maxLength)}...` : id;
  }

  /** Muestra confirmación de eliminación */
  confirmDelete(channel: Channel): void {
    this.channelToDelete.set(channel);
  }

  /** Cancela la eliminación */
  cancelDelete(): void {
    this.channelToDelete.set(null);
  }

  /** Elimina el canal */
  async deleteChannel(): Promise<void> {
    const channel = this.channelToDelete();
    if (!channel) return;

    try {
      await this.channelService.delete(channel.id);
      this.channelToDelete.set(null);
      this.refresh();
    } catch (error) {
      console.error('Error al eliminar canal:', error);
      // TODO: Mostrar notificación de error
    }
  }
}
