import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown, lucideSearch } from '@ng-icons/lucide';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { filter, map, startWith } from 'rxjs';
import { WorkspaceService } from '../core/services/workspace.service';

const PAGE_TITLES: Record<string, string> = {
	dashboard: 'Dashboard',
	workspaces: 'Workspaces',
	chats: 'Chats',
	channels: 'Channels',
	agents: 'Agentes',
	tools: 'Tools',
	flows: 'Flujos',
};

@Component({
	selector: 'site-header',
	imports: [HlmSidebarImports, NgIcon],
	providers: [provideIcons({ lucideSearch, lucideChevronDown })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<header class="border-border bg-card flex w-full items-center border-b">
			<div class="flex h-(--header-height) w-full items-center justify-between gap-3 px-6">
				<div class="flex min-w-0 items-center gap-3">
					<button hlmSidebarTrigger></button>
					<h1 class="font-heading text-[22px] font-semibold tracking-tight text-[var(--qa-navy-ink)]">
						{{ pageTitle() }}
					</h1>
				</div>

				<div class="flex items-center gap-4">
					<label class="border-border bg-muted hover:bg-muted/80 relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold text-[var(--qa-navy-ink)] transition-colors">
						<span class="bg-primary size-2 rounded-full"></span>
						<span class="max-w-40 truncate">Workspace: {{ activeWorkspaceName() }}</span>
						<ng-icon name="lucideChevronDown" size="16" class="text-muted-foreground" />
						<select
							class="absolute inset-0 cursor-pointer opacity-0"
							[value]="activeWorkspaceId() || ''"
							(change)="onWorkspaceChange($event)"
						>
							@if (!workspaces().length) {
								<option value="">Sin workspaces</option>
							} @else {
								@for (workspace of workspaces(); track workspace.id) {
									<option [value]="workspace.id">{{ workspace.name }}</option>
								}
							}
						</select>
					</label>

					<div class="relative hidden w-64 lg:block">
						<ng-icon
							name="lucideSearch"
							size="18"
							class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
						/>
						<input
							type="search"
							placeholder="Buscar agentes, flujos..."
							class="border-border bg-card focus:border-primary w-full rounded-xl border py-1.5 pr-3 pl-9 text-[13px] focus:ring-0 focus:outline-none"
						/>
					</div>
				</div>
			</div>
		</header>
	`,
})
export class SiteHeader {
	private readonly router = inject(Router);
	private readonly workspaceService = inject(WorkspaceService);

	private readonly currentPath = toSignal(
		this.router.events.pipe(
			filter((event): event is NavigationEnd => event instanceof NavigationEnd),
			map((event) => event.urlAfterRedirects),
			startWith(this.router.url),
		),
		{ initialValue: this.router.url },
	);

	pageTitle = computed(() => {
		const path = this.currentPath().split('?')[0];
		const segment = path.split('/').filter(Boolean)[1] || 'dashboard';
		return PAGE_TITLES[segment] || 'Quantum Agents';
	});

	workspaces = computed(() => this.workspaceService.workspaces());
	activeWorkspaceId = computed(() => this.workspaceService.activeWorkspaceId());
	activeWorkspaceName = computed(() => this.workspaceService.activeWorkspace()?.name || 'Sin workspace');

	constructor() {
		this.workspaceService.initialize();
	}

	onWorkspaceChange(event: Event): void {
		const target = event.target as HTMLSelectElement | null;
		if (!target?.value) {
			return;
		}
		this.workspaceService.setActiveWorkspace(target.value, true);
	}
}
