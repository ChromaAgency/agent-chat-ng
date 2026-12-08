import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { filter, map, startWith } from 'rxjs';
import { WorkspaceService } from '../core/services/workspace.service';

const PAGE_TITLES: Record<string, string> = {
	dashboard: 'Operaciones',
	workspaces: 'Workspaces',
	chats: 'Chats',
	channels: 'Canales',
	agents: 'Agentes',
	tools: 'Tools',
	flows: 'Flujos',
};

@Component({
	selector: 'site-header',
	imports: [HlmSidebarImports, NgIcon],
	providers: [provideIcons({ lucideChevronDown })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<header class="border-border bg-card flex h-(--header-height) w-full shrink-0 items-center border-b">
			<div class="flex h-full w-full items-center justify-between gap-4 px-6">
				<div class="flex min-w-0 items-center gap-3">
					<button
						type="button"
						hlmSidebarTrigger
						aria-label="Alternar barra lateral"
						class="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-8 shrink-0 items-center justify-center rounded-lg"
					></button>
					@if (showCompactTitle()) {
						<span class="text-muted-foreground truncate text-sm font-semibold">{{ pageTitle() }}</span>
					}
				</div>

				<div class="flex items-center gap-4">
					<label
						class="border-border bg-muted hover:bg-muted/80 relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold text-[var(--qa-navy-ink)] transition-colors"
					>
						<span class="bg-primary size-2 shrink-0 rounded-full"></span>
						<span class="max-w-40 truncate">Workspace: {{ activeWorkspaceName() }}</span>
						<ng-icon name="lucideChevronDown" size="16" class="text-muted-foreground" />
						<select
							class="absolute inset-0 cursor-pointer opacity-0"
							aria-label="Seleccionar workspace"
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

	/** Full-bleed routes keep a compact label; list pages own the H1 via qa-title. */
	showCompactTitle = computed(() => {
		const path = this.currentPath().split('?')[0];
		return (
			/^\/app\/flows\/(new|\d+\/edit)$/.test(path) ||
			/^\/app\/flows\/\d+\/sessions$/.test(path) ||
			/^\/app\/chats\/[^/]+\/[^/]+$/.test(path) ||
			/\/(new|edit)$/.test(path)
		);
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
