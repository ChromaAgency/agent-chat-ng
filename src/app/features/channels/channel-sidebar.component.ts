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
            <div pageSidebarHeader class="border-border border-b p-4">
                <h2 class="qa-sidebar-title">Canales</h2>
                <input
                    type="search"
                    placeholder="Buscar canales..."
                    [ngModel]="searchQuery()"
                    (ngModelChange)="searchQuery.set($event)"
                    class="qa-sidebar-search"
                />
            </div>

            <div pageSidebarContent class="p-2">
                @if (!workspaceId()) {
                    <div class="text-muted-foreground flex items-center justify-center px-2 py-8 text-center text-sm">
                        Selecciona un workspace para ver canales
                    </div>
                } @else if (isLoading()) {
                    <div class="text-muted-foreground flex items-center justify-center py-8 text-sm">Cargando...</div>
                } @else if (isError()) {
                    <div class="text-destructive flex items-center justify-center py-8 text-sm">Error al cargar</div>
                } @else if (filteredChannels().length === 0) {
                    <div class="text-muted-foreground flex items-center justify-center py-8 text-sm">Sin canales</div>
                } @else {
                    @for (channel of filteredChannels(); track channel.id) {
                        <a
                            [routerLink]="['/app/channels', channel.id, 'edit']"
                            routerLinkActive="bg-accent text-accent-foreground"
                            class="qa-sidebar-item"
                        >
                            <div class="font-medium">{{ channel.name }}</div>
                            <div class="text-muted-foreground text-sm line-clamp-1">{{ channel.description }}</div>
                        </a>
                    }
                }
            </div>

            <div pageSidebarFooter class="border-border border-t p-4">
                <a routerLink="/app/channels/new" class="qa-btn-primary w-full">
                    <ng-icon name="lucidePlus" size="14" />
                    Nuevo canal
                </a>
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