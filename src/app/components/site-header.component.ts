import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { HlmBreadCrumbImports } from '@spartan-ng/helm/breadcrumb';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import { BreadcrumbsService } from '../core/services/breadcrumbs.service';
import { WorkspaceService } from '../core/services/workspace.service';

@Component({
	selector: 'site-header',
	imports: [HlmSidebarImports, HlmSeparatorImports, HlmBreadCrumbImports, HlmInputGroupImports, NgIcon],
	providers: [provideIcons({ lucideSearch })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<header class="bg-background sticky top-0 z-50 flex w-full items-center border-b">
			<div class="flex h-(--header-height) w-full items-center gap-2 px-4">
				<button hlmSidebarTrigger></button>
				<hlm-separator orientation="vertical" class="mr-2" />
				<nav hlmBreadcrumb class="hidden sm:block">
					<ol hlmBreadcrumbList>
						@for (breadcrumb of breadcrumbsService.breadcrumbs(); track breadcrumb.url; let last = $last) {
							<li hlmBreadcrumbItem>
								@if (breadcrumb.url && !last) {
									<a hlmBreadcrumbLink [link]="breadcrumb.url">{{ breadcrumb.label }}</a>
								} @else {
									<a hlmBreadcrumbPage>{{ breadcrumb.label }}</a>
								}
							</li>
							@if (!last) {
								<li hlmBreadcrumbSeparator></li>
							}
						}
					</ol>
				</nav>

				<div class="ml-auto hidden items-center gap-2 lg:flex">
					<span class="text-muted-foreground text-xs font-medium uppercase">Workspace</span>
					<select
						class="border-input bg-background h-9 min-w-44 rounded-md border px-2 text-sm"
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
					<button
						class="border-input bg-background hover:bg-accent h-9 rounded-md border px-3 text-sm"
						(click)="goToWorkspaceAdmin()"
					>
						Administrar
					</button>
				</div>

				<div hlmInputGroup class="w-full sm:w-auto lg:w-72">
					<input hlmInputGroupInput placeholder="Type to search..." />
					<div hlmInputGroupAddon>
						<ng-icon name="lucideSearch" />
					</div>
				</div>
			</div>
		</header>
	`,
})
export class SiteHeader {
	private readonly router = inject(Router);
	private readonly workspaceService = inject(WorkspaceService);
	breadcrumbsService = inject(BreadcrumbsService);
	breadcrumbs = computed(() => this.breadcrumbsService.breadcrumbs());
	workspaces = computed(() => this.workspaceService.workspaces());
	activeWorkspaceId = computed(() => this.workspaceService.activeWorkspaceId());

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

	goToWorkspaceAdmin(): void {
		this.router.navigate(['/app/workspaces']);
	}
}