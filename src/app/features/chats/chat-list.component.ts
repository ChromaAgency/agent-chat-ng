import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { resource } from '@angular/core';
import { ThreadService } from '../../core/services/thread.service';
import type { Thread } from '../../models/thread.types';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';

/**
 * ChatListComponent - Lista de conversaciones/threads
 * 
 * Equivalente a agent-chat/src/app/(protected)/chats/page.tsx
 * Muestra todos los threads/conversaciones disponibles
 */
@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <!-- Estado de carga -->
    @if (isLoading()) {
      <div class="flex h-full items-center justify-center">
        <div class="text-center">
          <div class="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <p class="text-muted-foreground">Cargando conversaciones...</p>
        </div>
      </div>
    }

    <!-- Estado de error -->
    @else if (error()) {
      <div class="flex h-full items-center justify-center p-4">
        <div class="bg-destructive/10 text-destructive max-w-md rounded-lg border p-6">
          <h3 class="mb-2 text-lg font-semibold">Error al cargar conversaciones</h3>
          <p class="text-muted-foreground mb-4">{{ error()?.message || 'Error al obtener threads' }}</p>
          <button 
            class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
            (click)="refresh()"
          >
            Reintentar
          </button>
        </div>
      </div>
    }

    <!-- Lista de threads -->
    @else {
      @if (threads().length === 0) {
        <div class="flex h-full items-center justify-center">
          <div class="text-center">
            <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <svg class="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p class="text-muted-foreground mb-2 text-lg">No hay conversaciones activas</p>
            <p class="text-muted-foreground text-sm">Las conversaciones aparecerán aquí cuando los usuarios envíen mensajes</p>
          </div>
        </div>
      } @else {
        <div class="flex h-full flex-col bg-white">
          <!-- Header -->
          <div class="border-b border-gray-200 p-4">
            <h2 class="text-xl font-semibold">Conversaciones</h2>
            <p class="text-muted-foreground text-sm">{{ threads().length }} conversación{{ threads().length !== 1 ? 'es' : '' }} activa{{ threads().length !== 1 ? 's' : '' }}</p>
          </div>

          <!-- Lista -->
          <div class="flex-1 overflow-y-auto">
            @for (thread of threads(); track thread.id) {
              <a
                [routerLink]="['/chats', thread.id]"
                class="block border-b border-gray-100 p-4 transition-colors hover:bg-gray-50"
              >
                <div class="flex items-start gap-3">
                  <!-- Avatar -->
                  <div class="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                    <span class="text-lg font-semibold">
                      {{ getInitials(thread.title || 'Usuario') }}
                    </span>
                  </div>

                  <!-- Contenido -->
                  <div class="min-w-0 flex-1">
                    <div class="mb-1 flex items-center justify-between">
                      <h3 class="truncate font-semibold text-gray-900">
                        {{ thread.title || 'Conversación #' + thread.id }}
                      </h3>
                      @if (thread.updatedAt) {
                        <span class="text-muted-foreground ml-2 text-xs">
                          {{ formatDate(thread.updatedAt.toString()) }}
                        </span>
                      }
                    </div>

                    @if (thread.channelId) {
                      <div class="mb-2">
                        <span class="bg-secondary text-secondary-foreground inline-flex items-center rounded-md px-2 py-0.5 text-xs">
                          Canal ID: {{ thread.channelId }}
                        </span>
                      </div>
                    }

                    @if (thread.lastMessage) {
                      <p class="text-muted-foreground truncate text-sm">
                        {{ thread.lastMessage }}
                      </p>
                    }

                    <!-- Metadata -->
                    <div class="mt-2 flex items-center gap-3 text-xs text-gray-500">
                      @if (thread.messageCount !== undefined) {
                        <span>{{ thread.messageCount }} mensaje{{ thread.messageCount !== 1 ? 's' : '' }}</span>
                      }
                      @if (thread.status) {
                        <span class="capitalize">{{ thread.status }}</span>
                      }
                    </div>
                  </div>

                  <!-- Indicador de no leído -->
                  @if (thread.unreadCount && thread.unreadCount > 0) {
                    <div class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">
                      {{ thread.unreadCount > 9 ? '9+' : thread.unreadCount }}
                    </div>
                  }
                </div>
              </a>
            }
          </div>
        </div>
      }
    }
  `,
})
export class ChatListComponent {
  private threadService = inject(ThreadService);
  private readonly threadQuery = injectQuery(() => ({
    queryKey: ['threads'],
    queryFn: async () => {
      return await lastValueFrom(this.threadService.getThreads());
    },
  }))

  /** Estado de carga */
  isLoading = computed(() => this.threadQuery.isLoading());
  
  /** Error si ocurrió */
  error = computed(() => this.threadQuery.error());
  
  /** Lista de threads */
  threads = computed(() => {
    const data = this.threadQuery.data() ?? [];
    // Ordenar por fecha de actualización (más reciente primero)
    return [...data].sort((a, b) => {
      const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return dateB - dateA;
    });
  });

  /** Refresca la lista de threads */
  refresh(): void {
    this.threadQuery.refetch();
  }

  /** Obtiene iniciales para avatar */
  getInitials(name: string): string {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  /** Formatea fecha relativa */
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
