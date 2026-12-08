import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { PageSidebarComponent } from '../../components/page-sidebar.component';
import { ChannelService } from '../../core/services/channel.service';
import { ThreadService } from '../../core/services/thread.service';
import type { Thread } from '../../models/thread.types';

@Component({
  selector: 'chat-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageSidebarComponent],
  template: `
    <page-sidebar>
      <div pageSidebarHeader class="space-y-3 p-3">
        <h2 class="font-heading text-sm font-semibold text-[var(--qa-navy-ink)]">Conversaciones</h2>
        <input
          type="search"
          placeholder="Buscar conversación..."
          [ngModel]="searchQuery()"
          (ngModelChange)="searchQuery.set($event)"
          class="qa-sidebar-search"
        />
        <div class="flex flex-wrap gap-1">
          @for (filter of filters; track filter) {
            <button
              type="button"
              [class]="activeFilter() === filter ? 'qa-chip cursor-pointer' : 'qa-chip-muted cursor-pointer hover:bg-muted'"
              (click)="activeFilter.set(filter)"
            >
              {{ filter }}
            </button>
          }
        </div>
      </div>

      <div pageSidebarContent class="space-y-0.5 p-2">
        @if (isLoading()) {
          <div class="text-muted-foreground px-2 py-6 text-center text-xs">Cargando...</div>
        } @else if (isError()) {
          <div class="text-destructive px-2 py-6 text-center text-xs">Error al cargar</div>
        } @else if (filteredThreads().length === 0) {
          <div class="text-muted-foreground px-2 py-6 text-center text-xs">Sin conversaciones</div>
        } @else {
          @for (thread of filteredThreads(); track thread.id) {
            <a
              [routerLink]="['/app/chats', thread.channel, thread.id]"
              routerLinkActive="bg-muted text-primary"
              class="qa-sidebar-item"
            >
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm font-semibold text-[var(--qa-navy-ink)]">
                    {{ thread.title || 'Conversación #' + thread.id }}
                  </div>
                  <div class="text-muted-foreground mt-0.5 text-xs">Canal #{{ thread.channel }}</div>
                  @if (thread.lastMessage) {
                    <p class="text-muted-foreground mt-1 line-clamp-2 text-[11px]">{{ thread.lastMessage }}</p>
                  }
                </div>
                @if (thread.unreadCount && thread.unreadCount > 0) {
                  <span
                    class="bg-primary text-primary-foreground shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                  >
                    {{ thread.unreadCount > 9 ? '9+' : thread.unreadCount }}
                  </span>
                }
              </div>
            </a>
          }
        }
      </div>

      <div pageSidebarFooter class="p-3">
        <a [routerLink]="['/app/chats']" class="qa-btn-secondary w-full">Ver todas</a>
      </div>
    </page-sidebar>
  `,
})
export class ChatSidebarComponent {
  private readonly threadService = inject(ThreadService);
  private readonly channelService = inject(ChannelService);

  readonly searchQuery = signal('');
  readonly filters = ['Todos', 'Abiertos', 'Escalados'] as const;
  readonly activeFilter = signal<(typeof this.filters)[number]>('Todos');

  private readonly threadQuery = injectQuery(() => ({
    queryKey: ['chat-sidebar-threads-by-channel'],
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

  threads = computed(() => this.threadQuery.data() ?? []);
  isLoading = computed(() => this.threadQuery.isLoading());
  isError = computed(() => this.threadQuery.error() !== null);

  filteredThreads = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const filter = this.activeFilter();
    let list = [...this.threads()].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    if (filter === 'Abiertos') {
      list = list.filter((t) => this.isOpenThread(t));
    } else if (filter === 'Escalados') {
      list = list.filter((t) => this.isEscalatedThread(t));
    }

    if (query) {
      list = list.filter((t) => (t.title || '').toLowerCase().includes(query));
    }

    return list;
  });

  /** Sin status en API → se considera abierto salvo `closed` explícito. */
  private isOpenThread(thread: Thread): boolean {
    return thread.status !== 'closed';
  }

  // ponytail: API no expone "escalado"; pending + sentimiento bajo (threadFeeling ≤ 4) como proxy hasta campo dedicado.
  private isEscalatedThread(thread: Thread): boolean {
    if (thread.status === 'pending') {
      return true;
    }
    return thread.threadFeeling != null && thread.threadFeeling <= 4;
  }
}