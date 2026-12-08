import { Component, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChannelService } from '../../core/services/channel.service';
import type { Channel } from '../../models/channel.types';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';

@Component({
  selector: 'app-channel-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, HlmButton, NgIcon],
  providers: [provideIcons({ lucideSearch })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <h1 class="qa-title">Canales</h1>
          <p class="qa-subtitle">Conecta WhatsApp, Web, Email y Slack al workspace</p>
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
              placeholder="Buscar canales..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />
          </div>
          <a routerLink="/app/channels/new" class="qa-btn-primary shrink-0">+ Conectar canal</a>
        </div>
      </header>

      @if (isLoading()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Cargando canales...</p>
        </div>
      } @else if (error()) {
        <div class="qa-error">
          <p class="font-heading font-semibold">Error al cargar canales</p>
          <p class="mt-1 text-sm">{{ error()?.message || 'Error al obtener canales' }}</p>
          <button class="qa-btn-primary mt-3" (click)="refresh()">Reintentar</button>
        </div>
      } @else if (channels().length === 0) {
        <div class="qa-empty">
          <p class="text-muted-foreground text-sm">No hay canales configurados</p>
          <a routerLink="/app/channels/new" class="qa-btn-primary mt-4">Crear tu primer canal</a>
        </div>
      } @else if (filteredChannels().length === 0) {
        <div class="qa-empty">
          <p class="text-muted-foreground text-sm">Ningún canal coincide con “{{ searchQuery() }}”.</p>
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
                  <th class="text-muted-foreground hidden px-6 py-3 text-xs font-semibold lg:table-cell">
                    Agente / Flujo
                  </th>
                  <th class="text-muted-foreground px-6 py-3 text-right text-xs font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-border divide-y">
                @for (channel of filteredChannels(); track channel.id) {
                  <tr class="hover:bg-muted/40 transition-colors">
                    <td class="px-6 py-4">
                      <div class="font-heading text-sm font-semibold whitespace-nowrap text-[var(--qa-navy-ink)]">
                        {{ channel.name }}
                      </div>
                      @if (channel.externalId) {
                        <div class="text-muted-foreground mt-0.5 font-mono text-[11px]">
                          {{ truncateId(channel.externalId) }}
                        </div>
                      }
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                      <span class="qa-chip-muted border-border border">{{ channel.channelIntegration || channel.channelType }}</span>
                    </td>
                    <td class="text-muted-foreground hidden max-w-sm truncate px-6 py-4 text-[13px] md:table-cell">
                      {{ channel.description || '—' }}
                    </td>
                    <td class="text-muted-foreground hidden px-6 py-4 text-[13px] lg:table-cell">
                      @if (channel.agent != null && channel.agent !== '') {
                        Agente {{ channel.agent }}
                      } @else if (channel.flow != null) {
                        Flujo {{ channel.flow }}
                      } @else {
                        —
                      }
                    </td>
                    <td class="px-6 py-4 text-right whitespace-nowrap">
                      <div class="inline-flex items-center gap-2">
                        <a
                          class="qa-btn-secondary h-8 px-3 text-xs"
                          [routerLink]="['/app/channels', channel.id, 'edit']"
                        >
                          Editar
                        </a>
                        <button
                          type="button"
                          class="text-destructive hover:bg-destructive/10 h-8 rounded-xl px-2 text-xs font-semibold"
                          (click)="confirmDelete(channel)"
                        >
                          Eliminar
                        </button>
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

    @if (channelToDelete()) {
      <div
        class="bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
        (click)="cancelDelete()"
      >
        <div class="border-border bg-card w-full max-w-md rounded-xl border p-6" (click)="$event.stopPropagation()">
          <h3 class="font-heading mb-3 text-lg font-semibold text-[var(--qa-navy-ink)]">Eliminar canal</h3>
          <p class="text-muted-foreground text-sm">
            Esta acción eliminará
            <strong class="text-foreground">{{ channelToDelete()?.name }}</strong> de forma permanente.
          </p>
          <div class="mt-5 flex gap-2">
            <button type="button" class="qa-btn-secondary flex-1" (click)="cancelDelete()">Cancelar</button>
            <button hlmBtn variant="destructive" [disabled]="isDeleting()" (click)="deleteChannel()">
              {{ isDeleting() ? 'Eliminando...' : 'Eliminar' }}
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

  readonly searchQuery = signal('');
  readonly channelToDelete = signal<Channel | null>(null);
  readonly isDeleting = signal(false);

  isLoading = computed(() => this.channelQuery.isLoading());
  error = computed(() => this.channelQuery.error());
  channels = computed(() => this.channelQuery.data() ?? []);

  readonly filteredChannels = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const list = this.channels();
    if (!query) return list;
    return list.filter(
      (channel) =>
        channel.name.toLowerCase().includes(query) ||
        (channel.description || '').toLowerCase().includes(query) ||
        channel.channelType.toLowerCase().includes(query) ||
        channel.channelIntegration.toLowerCase().includes(query),
    );
  });

  refresh(): void {
    this.channelQuery.refetch();
  }

  truncateId(id: string, maxLength: number = 20): string {
    return id.length > maxLength ? `${id.substring(0, maxLength)}...` : id;
  }

  confirmDelete(channel: Channel): void {
    this.channelToDelete.set(channel);
  }

  cancelDelete(): void {
    this.channelToDelete.set(null);
  }

  async deleteChannel(): Promise<void> {
    const channel = this.channelToDelete();
    if (!channel) return;

    this.isDeleting.set(true);
    try {
      await this.channelService.delete(channel.id);
      this.channelToDelete.set(null);
      this.refresh();
    } catch (error) {
      console.error('Error al eliminar canal:', error);
    } finally {
      this.isDeleting.set(false);
    }
  }
}