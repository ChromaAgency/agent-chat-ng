import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PageSidebarComponent } from '../../components/page-sidebar.component';
import { AgentService } from '../../core/services/agent.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { HlmIcon } from '@spartan-ng/helm/icon';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { Agent } from '../../models/agent.types';
import { lastValueFrom } from 'rxjs';


@Component({
    selector: 'agent-sidebar',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        PageSidebarComponent,
        NgIcon
    ],
    providers: [
        provideIcons({
            lucidePlus
        })
    ],
    template: `
        <page-sidebar>
            <div pageSidebarHeader class="p-4 border-b">
                <h2 class="text-lg font-semibold mb-3">Agents</h2>
                <input
                    hlmInput
                    type="search"
                    placeholder="Search agents..."
                    [(ngModel)]="searchQuery"
                    class="w-full"
                />
            </div>

            <div pageSidebarContent class="p-2">
                @if (!workspaceId()) {
                    <div class="flex items-center justify-center py-8 text-muted-foreground">
                        <span>Selecciona un workspace para ver agentes</span>
                    </div>
                } @else if (isLoading()) {
                    <div class="flex items-center justify-center py-8">
                        <span>Loading agents...</span>
                    </div>
                } @else if (isError()) {
                    <div class="flex items-center justify-center py-8 text-red-500">
                        <span>Error loading agents</span>
                    </div>
                } @else if (filteredAgents().length === 0) {
                    <div class="flex items-center justify-center py-8 text-muted-foreground">
                        <span>No agents found</span>
                    </div>
                } @else {
                    @for (agent of filteredAgents(); track agent.id) {
                        <a
                            [routerLink]="['/app/agents/', agent.id, 'edit']"
                            routerLinkActive="bg-accent"
                            class="block p-3 rounded-md hover:bg-accent/50 transition-colors cursor-pointer"
                        >
                            <div class="font-medium">{{ agent.name }}</div>
                            @if (agent.description) {
                                <div class="text-sm text-muted-foreground line-clamp-2">
                                    {{ agent.description }}
                                </div>
                            }
                        </a>
                    }
                }
            </div>

            <div pageSidebarFooter class="p-4 border-t">
                    
                <a [routerLink]="['/app/agents/new']">
                <button
                    hlmBtn
                    variant="outline"
                    class="w-full"
                >
                    <ng-icon name="lucidePlus" class="mr-2" size="sm" />
                    New Agent
                </button>
                </a>
            </div>
        </page-sidebar>
    `,
})
export class AgentSidebarComponent {
    private agentService = inject(AgentService);
    private workspaceService = inject(WorkspaceService);

    searchQuery = '';
    workspaceId = computed(() => this.workspaceService.activeWorkspaceId());
    agentsQuery = injectQuery(() => ({
        queryKey: ['agents-sidebar', this.workspaceId()],
        enabled: !!this.workspaceId(),
        queryFn: () => lastValueFrom(this.agentService.getAgents()),
    }));
    agents = computed(() => this.agentsQuery.data() || []);
    isLoading = computed(() => this.agentsQuery.isLoading());
    isError = computed(() => this.agentsQuery.error() !== null);

    filteredAgents = computed(() => {
        const agents = this.agents();
        const query = this.searchQuery.toLowerCase().trim();
        if (!query) return agents;
        return agents.filter(
            (a:Agent) =>
                a.name.toLowerCase().includes(query) ||
                (a.description?.toLowerCase().includes(query) ?? false)
        );
    });
}