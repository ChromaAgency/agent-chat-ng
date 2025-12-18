import { Component, computed, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  SidebarContainerComponent,
  SidebarContentComponent,
  SidebarHeaderComponent,
  SidebarGroupComponent,
  SidebarGroupContentComponent,
} from './ui/sidebar.component';
import { AgentService } from '../core/services/agent.service';
import { ChannelService } from '../core/services/channel.service';
import { ThreadService } from '../core/services/thread.service';
import type { Agent } from '../models/agent.types';
import type { Channel } from '../models/channel.types';
import type { Thread } from '../models/thread.types';
import { IconSearch } from './ui/icons.component';

/**
 * PageSidebar - Dynamic contextual sidebar
 * Changes content based on current route (agents/channels/chats)
 * Angular version of agent-chat's page-sidebar.tsx
 */
@Component({
  selector: 'page-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    SidebarContainerComponent,
    SidebarContentComponent,
    SidebarHeaderComponent,
    SidebarGroupComponent,
    SidebarGroupContentComponent,
    IconSearch,
  ],
  template: `
    @if (shouldDisplay()) {
      <app-sidebar-container collapsible="none" class="hidden md:flex">
        <!-- Header -->
        <sidebar-header class="gap-3.5 border-b p-4">
          <div class="flex w-full items-center justify-between">
            <div class="text-base font-medium text-foreground capitalize">
              {{ currentPage() }}
            </div>
          </div>
          <div class="relative">
            <icon-search class="text-muted-foreground absolute left-2 top-2.5" [size]="16" />
            <input
              type="search"
              placeholder="Type to search..."
              [(ngModel)]="searchQuery"
              class="bg-background h-8 w-full rounded-md border px-8 text-sm shadow-none outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
        </sidebar-header>

        <!-- Content -->
        <sidebar-content>
          <sidebar-group class="px-0">
            <sidebar-group-content>
              @if (isLoading()) {
                <div class="flex flex-col items-center gap-2 p-4">
                  <span class="text-muted-foreground text-sm">Loading...</span>
                </div>
              } @else if (isError()) {
                <div class="flex flex-col items-center gap-2 p-4">
                  <span class="text-destructive text-sm">Error loading data</span>
                </div>
              } @else {
                @switch (currentPage()) {
                  @case ('agents') {
                    @for (agent of filteredAgents(); track agent.id) {
                      <a
                        [routerLink]="['/agents', agent.id]"
                        class="flex flex-col items-start gap-2 whitespace-nowrap border-b p-4 text-sm leading-tight last:border-b-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      >
                        <div class="flex w-full items-center gap-2">
                          <span>{{ agent.name }}</span>
                          <span class="text-muted-foreground ml-auto text-xs">Agent</span>
                        </div>
                        <span class="line-clamp-2 w-full whitespace-break-spaces text-xs">
                          {{ agent.description }}
                        </span>
                      </a>
                    }
                  }
                  @case ('channels') {
                    @for (channel of filteredChannels(); track channel.id) {
                      <a
                        [routerLink]="['/channels', channel.id]"
                        class="flex flex-col items-start gap-2 whitespace-nowrap border-b p-4 text-sm leading-tight last:border-b-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      >
                        <div class="flex w-full items-center gap-2">
                          <span>{{ channel.name }}</span>
                          <span class="text-muted-foreground ml-auto text-xs">{{
                            channel.channelType
                          }}</span>
                        </div>
                        <span class="line-clamp-2 w-full whitespace-break-spaces text-xs">
                          {{ channel.description }}
                        </span>
                      </a>
                    }
                  }
                  @case ('chats') {
                    @for (thread of filteredThreads(); track thread.id) {
                      <a
                        [routerLink]="['/chats', thread.id]"
                        class="flex flex-col items-start gap-2 whitespace-nowrap border-b p-4 text-sm leading-tight last:border-b-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      >
                        <div class="flex w-full items-center gap-2">
                          <span>{{ thread.title || 'Untitled' }}</span>
                          <span class="text-muted-foreground ml-auto text-xs">{{
                            thread.createdAt | date: 'short'
                          }}</span>
                        </div>
                      </a>
                    }
                  }
                }
              }
            </sidebar-group-content>
          </sidebar-group>
        </sidebar-content>
      </app-sidebar-container>
    }
  `,
})
export class PageSidebarComponent {
  private router = inject(Router);
  private agentService = inject(AgentService);
  private channelService = inject(ChannelService);
  private threadService = inject(ThreadService);

  searchQuery = '';

  currentPage = computed(() => {
    const path = this.router.url.split('/')[1];
    return path || '';
  });

  shouldDisplay = computed(() => {
    const page = this.currentPage();
    return page !== 'dashboard' && ['agents', 'channels', 'chats'].includes(page);
  });

  // Resources based on current page
  agents = computed(() => this.agentService.agentsResource.value() || []);
  channels = computed(() => this.channelService.channelsResource.value() || []);
  threads = computed(() => this.threadService.threadsResource.value() || []);

  isLoading = computed(() => {
    const page = this.currentPage();
    if (page === 'agents') return this.agentService.agentsResource.isLoading();
    if (page === 'channels') return this.channelService.channelsResource.isLoading();
    if (page === 'chats') return this.threadService.threadsResource.isLoading();
    return false;
  });

  isError = computed(() => {
    const page = this.currentPage();
    if (page === 'agents') return this.agentService.agentsResource.error() !== undefined;
    if (page === 'channels') return this.channelService.channelsResource.error() !== undefined;
    if (page === 'chats') return this.threadService.threadsResource.error() !== undefined;
    return false;
  });

  // Filtered lists with search
  filteredAgents = computed(() => {
    const agents = this.agents();
    const query = this.searchQuery.toLowerCase();
    if (!query) return agents;
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(query) || (a.description?.toLowerCase().includes(query) ?? false)
    );
  });

  filteredChannels = computed(() => {
    const channels = this.channels();
    const query = this.searchQuery.toLowerCase();
    if (!query) return channels;
    return channels.filter(
      (c) =>
        c.name.toLowerCase().includes(query) || c.description.toLowerCase().includes(query)
    );
  });

  filteredThreads = computed(() => {
    const threads = this.threads();
    const query = this.searchQuery.toLowerCase();
    if (!query) return threads;
    return threads.filter((t) => t.title?.toLowerCase().includes(query));
  });
}
