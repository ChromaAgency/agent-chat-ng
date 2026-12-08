import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { ChannelService } from '../../core/services/channel.service';
import { ThreadService } from '../../core/services/thread.service';

/**
 * ChatListComponent - Lista de conversaciones/threads
 */
@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <h1 class="qa-title">Conversaciones</h1>
          <p class="qa-subtitle">Hilos activos en todos los canales del workspace</p>
        </div>
      </header>

      @if (isLoading()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Cargando conversaciones...</p>
        </div>
      } @else if (error()) {
        <div class="qa-error">
          <p class="font-heading font-semibold">Error al cargar conversaciones</p>
          <p class="mt-1 text-sm">{{ error()?.message || 'Error al obtener threads' }}</p>
          <button class="qa-btn-primary mt-3" (click)="refresh()">Reintentar</button>
        </div>
      } @else if (threads().length === 0) {
        <div class="qa-empty">
          <p class="font-heading text-base font-semibold text-[var(--qa-navy-ink)]">No hay conversaciones activas</p>
          <p class="text-muted-foreground mt-2 text-sm">
            Las conversaciones aparecerán aquí cuando los usuarios envíen mensajes
          </p>
        </div>
      } @else {
        <section class="qa-table-wrap">
          <div class="qa-table-head">
            <h2 class="font-heading text-base font-semibold text-[var(--qa-navy-ink)]">Todas las conversaciones</h2>
            <p class="text-muted-foreground mt-0.5 text-sm">
              {{ threads().length }} conversación{{ threads().length !== 1 ? 'es' : '' }}
            </p>
          </div>

          <div class="divide-border max-h-[min(70vh,720px)] divide-y overflow-y-auto">
            @for (thread of threads(); track thread.id) {
              <a
                [routerLink]="['/app/chats', thread.channel, thread.id]"
                class="hover:bg-muted/40 block px-6 py-4 transition-colors"
              >
                <div class="flex items-start gap-3">
                  <div
                    class="bg-primary text-primary-foreground flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                  >
                    <span class="font-heading text-sm font-semibold">
                      {{ getInitials(thread.title || 'Usuario') }}
                    </span>
                  </div>

                  <div class="min-w-0 flex-1">
                    <div class="mb-1 flex items-center justify-between gap-2">
                      <h3 class="font-heading truncate font-semibold text-[var(--qa-navy-ink)]">
                        {{ thread.title || 'Conversación #' + thread.id }}
                      </h3>
                      <span class="text-muted-foreground shrink-0 text-xs tabular-nums">
                        {{ formatDate(thread.updatedAt.toString()) }}
                      </span>
                    </div>

                    <div class="mb-2 flex flex-wrap items-center gap-2">
                      <span class="qa-chip-muted border-border border">Canal #{{ thread.channel }}</span>
                      @if (thread.status) {
                        <span class="qa-chip">{{ thread.status }}</span>
                      }
                    </div>

                    @if (thread.lastMessage) {
                      <p class="text-muted-foreground truncate text-sm">{{ thread.lastMessage }}</p>
                    }

                    @if (thread.messageCount !== undefined) {
                      <p class="text-muted-foreground mt-2 text-xs">
                        {{ thread.messageCount }} mensaje{{ thread.messageCount !== 1 ? 's' : '' }}
                      </p>
                    }
                  </div>

                  @if (thread.unreadCount && thread.unreadCount > 0) {
                    <div
                      class="bg-primary text-primary-foreground flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold"
                    >
                      {{ thread.unreadCount > 9 ? '9+' : thread.unreadCount }}
                    </div>
                  }
                </div>
              </a>
            }
          </div>
        </section>
      }
    </section>
  `,
})
export class ChatListComponent {
  private readonly threadService = inject(ThreadService);
  private readonly channelService = inject(ChannelService);

  private readonly threadQuery = injectQuery(() => ({
    queryKey: ['threads-by-channel'],
    queryFn: async () => {
      const channels = await lastValueFrom(this.channelService.getChannels());
      const threadCollections = await Promise.all(
        channels.map(async (channel) => {
          return await lastValueFrom(this.threadService.getThreads(channel.id));
        })
      );

      return threadCollections.flat();
    },
  }));

  isLoading = computed(() => this.threadQuery.isLoading());
  error = computed(() => this.threadQuery.error());

  threads = computed(() => {
    const data = this.threadQuery.data() ?? [];
    return [...data].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  });

  refresh(): void {
    this.threadQuery.refetch();
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map((word) => word[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Ahora';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;

    return date.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
  }
}