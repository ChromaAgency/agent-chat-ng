import { Component, computed, inject } from '@angular/core';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';
import {
  lucideCommand,
  lucideGauge,
  lucideMessageSquare,
  lucideFolderOpen,
  lucideSettings2,
  lucideSettings,
  lucideGitBranch,
  lucideMic,
} from '@ng-icons/lucide';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { AuthService } from '../core/services/auth.service';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  imports: [HlmSidebarImports, NgIcon, HlmAvatarImports, RouterLink, RouterLinkActive],
  providers: [
    provideIcons({
      lucideCommand,
      lucideGauge,
      lucideMessageSquare,
      lucideFolderOpen,
      lucideSettings2,
      lucideSettings,
      lucideGitBranch,
      lucideMic,
    }),
  ],
  template: `
    <hlm-sidebar variant="sidebar" collapsible="icon">
      <hlm-sidebar-header class="gap-0 px-2 pt-4 pb-0">
        <div class="flex items-center gap-1 px-1 group-data-[collapsible=icon]:justify-center">
          <a
            routerLink="/app/dashboard"
            class="hover:bg-muted flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-2 transition-colors group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:px-0"
          >
            <div
              class="bg-[var(--qa-navy)] flex size-8 shrink-0 items-center justify-center rounded-xl text-white"
            >
              <img src="qc-round-black.webp" alt="Quantum Agents" class="h-5 w-5 brightness-0 invert" />
            </div>
            <div class="min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
              <div class="font-heading truncate text-sm font-semibold text-[var(--qa-navy-ink)]">
                Quantum Agents
              </div>
              <div class="text-muted-foreground truncate text-[11px]">AI Operations</div>
            </div>
          </a>
        </div>
      </hlm-sidebar-header>

      <hlm-sidebar-content class="px-2 pt-6">
        <ul hlmSidebarMenu class="gap-1">
          @for (item of navItems(); track item.url) {
            <li hlmSidebarMenuItem>
              <a
                hlmSidebarMenuButton
                [routerLink]="item.url"
                [attr.title]="item.title"
                routerLinkActive="bg-muted text-primary font-semibold"
                class="h-10 rounded-xl px-2"
              >
                <ng-icon [name]="item.icon" class="text-base" />
                <span>{{ item.title }}</span>
              </a>
            </li>
          }
        </ul>
      </hlm-sidebar-content>

      <hlm-sidebar-footer class="border-sidebar-border border-t px-2 py-3">
        <ul hlmSidebarMenu>
          @if (currentUser(); as user) {
            <li hlmSidebarMenuItem>
              <button hlmSidebarMenuButton class="w-full rounded-xl" [attr.title]="user.email">
                <hlm-avatar>
                  <img src="/assets/avatar.png" alt="" hlmAvatarImage />
                  <span class="text-sm font-medium" hlmAvatarFallback>
                    {{ user.email.charAt(0).toUpperCase() }}
                  </span>
                </hlm-avatar>
                <span class="truncate text-xs font-semibold">{{ user.email }}</span>
              </button>
            </li>
          }
        </ul>
      </hlm-sidebar-footer>
    </hlm-sidebar>
  `,
})
export class AppSidebarComponent {
  private authService = inject(AuthService);

  navItems = computed(() => [
    { title: 'Operaciones', url: '/app/dashboard', icon: 'lucideGauge' },
    { title: 'Workspaces', url: '/app/workspaces', icon: 'lucideCommand' },
    { title: 'Chats', url: '/app/chats', icon: 'lucideMessageSquare' },
    { title: 'Canales', url: '/app/channels', icon: 'lucideFolderOpen' },
    { title: 'Agentes', url: '/app/agents', icon: 'lucideSettings2' },
    { title: 'Voz', url: '/app/voice/conversations', icon: 'lucideMic' },
    { title: 'Tools', url: '/app/tools', icon: 'lucideSettings' },
    { title: 'Flujos', url: '/app/flows', icon: 'lucideGitBranch' },
  ]);

  currentUser = computed(() => {
    const token = this.authService.getAccessToken();
    if (!token) return null;
    // ponytail: AuthService.getCurrentUser() is stubbed — decode JWT email claim when present
    const email = this.emailFromAccessToken(token);
    if (!email) return null;
    return { email };
  });

  private emailFromAccessToken(token: string): string | null {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    try {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as Record<string, unknown>;
      const raw = payload['email'];
      return typeof raw === 'string' && raw.includes('@') ? raw : null;
    } catch {
      return null;
    }
  }
}
