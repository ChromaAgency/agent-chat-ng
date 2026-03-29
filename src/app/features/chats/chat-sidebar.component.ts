import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { lastValueFrom } from 'rxjs';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { PageSidebarComponent } from '../../components/page-sidebar.component';
import { ChannelService } from '../../core/services/channel.service';
import { ThreadService } from '../../core/services/thread.service';

@Component({
  selector: 'chat-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageSidebarComponent],
  template: `
    <page-sidebar>
      <div pageSidebarHeader class="border-b p-4">
        <h2 class="mb-3 text-lg font-semibold">Conversaciones</h2>
        <input
          type="search"
          placeholder="Buscar conversación..."
          [(ngModel)]="searchQuery"
          class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
      </div>

      <div pageSidebarContent class="p-2">
        @if (isLoading()) {
          <div class="flex items-center justify-center py-8">
            <span class="text-sm text-muted-foreground">Cargando conversaciones...</span>
          </div>
        } @else if (isError()) {
          <div class="flex items-center justify-center py-8 text-red-500">
            <span class="text-sm">Error cargando conversaciones</span>
          </div>
        } @else if (filteredThreads().length === 0) {
          <div class="flex items-center justify-center py-8 text-muted-foreground">
            <span class="text-sm">No hay conversaciones</span>
          </div>
        } @else {
          @for (thread of filteredThreads(); track thread.id) {
            <a
              [routerLink]="['/app/chats', thread.channel, thread.id]"
              routerLinkActive="bg-accent"
              class="block cursor-pointer rounded-md p-3 transition-colors hover:bg-accent/50"
            >
              <div class="font-medium">{{ thread.title || 'Conversación #' + thread.id }}</div>
              <div class="text-xs text-muted-foreground">Canal #{{ thread.channel }}</div>
            </a>
          }
        }
      </div>

      <div pageSidebarFooter class="border-t p-4">
        <a
          [routerLink]="['/app/chats']"
          class="inline-flex w-full items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent"
        >
          Ver todas
        </a>
      </div>
    </page-sidebar>
  `,
})
export class ChatSidebarComponent {
  private readonly threadService = inject(ThreadService);
  private readonly channelService = inject(ChannelService);

  searchQuery = '';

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
    const query = this.searchQuery.toLowerCase().trim();
    const sorted = [...this.threads()].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

    if (!query) return sorted;
    return sorted.filter((t) => (t.title || '').toLowerCase().includes(query));
  });
}
