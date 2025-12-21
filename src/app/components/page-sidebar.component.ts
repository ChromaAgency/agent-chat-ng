import { Component, computed, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentService } from '../core/services/agent.service';
import { ChannelService } from '../core/services/channel.service';
import { ThreadService } from '../core/services/thread.service';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';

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
    HlmSidebarImports
  ],
  template: `

    <hlm-sidebar [sidebarContainerClass]="'left-(--sidebar-width)'" >
          <hlm-sidebar-header>
            <ng-content select="[pageSidebarHeader]" />
          </hlm-sidebar-header>
          <hlm-sidebar-content>
            <ng-content select="[pageSidebarContent]" />
          </hlm-sidebar-content>
          <hlm-sidebar-footer>
            <ng-content select="[pageSidebarFooter]" />
          </hlm-sidebar-footer>
        </hlm-sidebar>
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
  agents = computed(() => this.agentService.agents() || []);
  channels = computed(() => this.channelService.channels() || []);
  threads = computed(() => this.threadService.threads() || []);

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
