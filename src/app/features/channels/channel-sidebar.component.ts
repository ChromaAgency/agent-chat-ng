import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PageSidebarComponent } from '../../components/page-sidebar.component';
import { ChannelService } from '../../core/services/channel.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';


@Component({
    selector: 'channel-sidebar',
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
                <h2 class="text-lg font-semibold mb-3">Channels</h2>
                <input
                    hlmInput
                    type="search"
                    placeholder="Search channels..."
                    [ngModel]="searchQuery()"
                    (ngModelChange)="searchQuery.set($event)"
                    class="w-full"
                />
            </div>

            <div pageSidebarContent class="p-2">
                @if (!workspaceId()) {
                    <div class="flex items-center justify-center py-8 text-muted-foreground">
                        <span>Selecciona un workspace para ver canales</span>
                    </div>
                } @else if (isLoading()) {
                    <div class="flex items-center justify-center py-8">
                        <span>Loading channels...</span>
                    </div>
                } @else if (isError()) {
                    <div class="flex items-center justify-center py-8 text-red-500">
                        <span>Error loading channels</span>
                    </div>
                } @else if (filteredChannels().length === 0) {
                    <div class="flex items-center justify-center py-8 text-muted-foreground">
                        <span>No channels found</span>
                    </div>
                } @else {
                    @for (channel of filteredChannels(); track channel.id) {
                        <a
                            [routerLink]="['/app/channels', channel.id, 'edit']"
                            routerLinkActive="bg-accent"
                            class="block p-3 rounded-md hover:bg-accent/50 transition-colors cursor-pointer"
                        >
                            <div class="font-medium">{{ channel.name }}</div>
                            <div class="text-sm text-muted-foreground">{{ channel.description }}</div>
                        </a>
                    }
                }
            </div>

            <div pageSidebarFooter class="p-4 border-t">
                <button
                    hlmBtn
                    variant="outline"
                    class="w-full"
                    [routerLink]="['/app/channels/new']"
                >
                    <ng-icon name="lucidePlus" class="mr-2" size="sm" />
                    New Channel
                </button>
            </div>
        </page-sidebar>
    `,
})
export class ChannelSidebarComponent {
    private channelService = inject(ChannelService);
    private workspaceService = inject(WorkspaceService);

    searchQuery = signal('');
    workspaceId = computed(() => this.workspaceService.activeWorkspaceId());
    channelsQuery = injectQuery(() => ({
        queryKey: ['channels-sidebar', this.workspaceId()],
        enabled: !!this.workspaceId(),
        queryFn: () => lastValueFrom(this.channelService.getChannels()),
    }));

    channels = computed(() => this.channelsQuery.data() || []);
    isLoading = computed(() => this.channelsQuery.isLoading());
    isError = computed(() => this.channelsQuery.error() !== null);

    filteredChannels = computed(() => {
        const channels = this.channels();
        const query = this.searchQuery().toLowerCase().trim();
        if (!query) return channels;
        return channels.filter(
            (c) =>
                c.name.toLowerCase().includes(query) || c.description.toLowerCase().includes(query)
        );
    });

}