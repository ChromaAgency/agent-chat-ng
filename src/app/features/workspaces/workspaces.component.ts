import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { injectMutation } from '@tanstack/angular-query-experimental';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { lastValueFrom } from 'rxjs';
import { WorkspaceService } from '../../core/services/workspace.service';
import { WorkspaceMember, WorkspaceRole } from '../../models/workspace.types';

@Component({
  selector: 'app-workspaces',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIcon],
  providers: [provideIcons({ lucideSearch })],
  templateUrl: './workspaces.component.html',
  styleUrl: './workspaces.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkspacesComponent {
  private readonly workspaceService = inject(WorkspaceService);

  readonly workspaces = computed(() => this.workspaceService.workspaces());
  readonly activeWorkspace = computed(() => this.workspaceService.activeWorkspace());
  readonly members = computed(() => this.workspaceService.members());
  readonly hasWorkspaces = computed(() => this.workspaceService.hasWorkspaces());
  readonly isLoadingWorkspaces = computed(() => this.workspaceService.workspacesResource.isLoading());
  readonly isLoadingMembers = computed(() => this.workspaceService.membersResource.isLoading());

  readonly createWorkspaceName = signal('');
  readonly createWorkspaceDescription = signal('');
  readonly createWorkspaceError = signal<string | null>(null);

  readonly inviteEmail = signal('');
  readonly inviteRole = signal<WorkspaceRole>('viewer');
  readonly inviteError = signal<string | null>(null);
  readonly memberSearch = signal('');

  readonly filteredMembers = computed(() => {
    const query = this.memberSearch().toLowerCase().trim();
    const members = this.members();
    if (!query) return members;
    return members.filter((member) => {
      const name = (member.name || member.username || '').toLowerCase();
      return name.includes(query) || member.email.toLowerCase().includes(query) || member.role.includes(query);
    });
  });

  readonly roleOptions: WorkspaceRole[] = ['owner', 'admin', 'editor', 'viewer'];

  readonly createWorkspaceMutation = injectMutation(() => ({
    mutationFn: async (payload: { name: string; description?: string }) =>
      lastValueFrom(this.workspaceService.createWorkspace(payload)),
    onSuccess: () => {
      this.createWorkspaceName.set('');
      this.createWorkspaceDescription.set('');
      this.createWorkspaceError.set(null);
    },
    onError: (error) => {
      this.createWorkspaceError.set(this.toErrorMessage(error));
    },
  }));

  readonly inviteMemberMutation = injectMutation(() => ({
    mutationFn: async (payload: { workspaceId: string; email: string; role: WorkspaceRole }) =>
      lastValueFrom(
        this.workspaceService.inviteMember(payload.workspaceId, {
          email: payload.email,
          role: payload.role,
        })
      ),
    onSuccess: () => {
      this.inviteEmail.set('');
      this.inviteRole.set('viewer');
      this.inviteError.set(null);
    },
    onError: (error) => {
      this.inviteError.set(this.toErrorMessage(error));
    },
  }));

  constructor() {
    this.workspaceService.initialize();
  }

  selectWorkspace(workspaceId: string): void {
    this.memberSearch.set('');
    this.workspaceService.setActiveWorkspace(workspaceId, true);
  }

  async createWorkspace(): Promise<void> {
    const name = this.createWorkspaceName().trim();
    if (!name) {
      this.createWorkspaceError.set('El nombre del workspace es obligatorio.');
      return;
    }

    this.createWorkspaceMutation.mutate({
      name,
      description: this.createWorkspaceDescription().trim() || undefined,
    });
  }

  async inviteUser(): Promise<void> {
    const workspace = this.activeWorkspace();
    if (!workspace) {
      this.inviteError.set('Primero selecciona un workspace.');
      return;
    }

    const email = this.inviteEmail().trim();
    if (!email || !this.isEmail(email)) {
      this.inviteError.set('Ingresa un email valido para enviar la invitacion.');
      return;
    }

    this.inviteMemberMutation.mutate({
      workspaceId: workspace.id,
      email,
      role: this.inviteRole(),
    });
  }

  refresh(): void {
    this.workspaceService.refreshWorkspaces();
    this.workspaceService.refreshMembers();
  }

  focusCreate(): void {
    document.getElementById('create-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    queueMicrotask(() => document.getElementById('workspace-name')?.focus());
  }

  memberDisplayName(member: WorkspaceMember): string {
    return member.name || member.username || member.email.split('@')[0] || member.email;
  }

  memberInitials(member: WorkspaceMember): string {
    const source = this.memberDisplayName(member).trim();
    const parts = source.split(/[\s._-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  memberStatus(member: WorkspaceMember): 'active' | 'invited' | 'disabled' {
    if (member.status) return member.status;
    return member.isActive === false ? 'disabled' : 'active';
  }

  statusLabel(member: WorkspaceMember): string {
    const status = this.memberStatus(member);
    if (status === 'invited') return 'Invitado';
    if (status === 'disabled') return 'Inactivo';
    return 'Activo';
  }

  statusClass(member: WorkspaceMember): string {
    return this.memberStatus(member) === 'active' ? 'qa-status-online' : 'qa-status-idle';
  }

  roleChipClass(role: WorkspaceRole): string {
    if (role === 'owner' || role === 'admin') {
      return 'qa-chip';
    }
    return 'qa-chip-muted';
  }

  private isEmail(value: string): boolean {
    return /^\S+@\S+\.\S+$/.test(value);
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    return 'No se pudo completar la operacion. Intenta nuevamente.';
  }
}
