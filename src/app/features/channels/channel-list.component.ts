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
    <div class="qa-page">
      <header class="qa-page-header">
        <div>
          <h1 class="qa-title">Canales</h1>
          <p class="qa-subtitle">Conecta WhatsApp, Web, Email y Slack al workspace</p>
        </div>
        <a routerLink="/app/channels/new" class="qa-btn-primary">+ Conectar canal</a>
      </header>

      @if (isLoading()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Cargando canales...</p>
        </div>
      } @else if (error()) {
        <div class="qa-error">
          <h3 class="font-heading mb-2 text-lg font-semibold">Error al cargar canales</h3>
          <p class="text-muted-foreground mb-4 text-sm">{{ error()?.message || 'Error al obtener canales' }}</p>
          <button class="qa-btn-primary" (click)="refresh()">Reintentar</button>
        </div>
      } @else if (channels().length === 0) {
        <div class="qa-empty">
          <p class="text-muted-foreground mb-4 text-sm">No hay canales configurados</p>
          <a routerLink="/app/channels/new" class="qa-btn-primary">Crear tu primer canal</a>
        </div>
      } @else {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          @for (channel of channels(); track channel.id) {
            <article class="qa-card flex flex-col">
              <div class="mb-3">
                <h3 class="font-heading text-lg font-semibold tracking-tight">{{ channel.name }}</h3>
                <div class="mt-2 flex flex-wrap gap-2">
                  <span class="qa-chip">{{ channel.channelType }}</span>
                  @if (channel.channelIntegration) {
                    <span class="qa-chip-muted">{{ channel.channelIntegration }}</span>
                  }
                </div>
              </div>

              @if (channel.description) {
                <p class="text-muted-foreground mb-4 line-clamp-2 text-sm">{{ channel.description }}</p>
              }

              <div class="text-muted-foreground mb-4 mt-auto space-y-1.5 text-sm">
                @if (channel.externalId) {
                  <p><span class="font-medium">ID:</span> <span class="font-mono text-xs">{{ truncateId(channel.externalId) }}</span></p>
                }
                @if (channel.agent != null && channel.agent !== '') {
                  <p><span class="font-medium">Agente:</span> {{ channel.agent }}</p>
                }
                @if (channel.flow != null) {
                  <p><span class="font-medium">Flujo:</span> {{ channel.flow }}</p>
                }
              </div>

              <div class="border-border flex gap-2 border-t pt-4">
                <a [routerLink]="['/app/channels', channel.id, 'edit']" class="qa-btn-secondary h-8 flex-1">Editar</a>
                <button hlmBtn variant="destructive" (click)="confirmDelete(channel)">Eliminar</button>
              </div>
            </article>
          }
        </div>
      }
    </div>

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
