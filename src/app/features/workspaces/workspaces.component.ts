import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { injectMutation } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { WorkspaceService } from '../../core/services/workspace.service';
import { WorkspaceRole } from '../../models/workspace.types';

@Component({
  selector: 'app-workspaces',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
