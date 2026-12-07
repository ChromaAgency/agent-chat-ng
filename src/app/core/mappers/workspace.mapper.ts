import {
  ApiWorkspace,
  ApiWorkspaceMember,
  Workspace,
  WorkspaceMember,
  WorkspaceRole,
} from '../../models/workspace.types';

const DEFAULT_MEMBER_ROLE: WorkspaceRole = 'viewer';

function normalizeWorkspaceRole(role: unknown): WorkspaceRole | undefined {
  if (role === 'owner' || role === 'admin' || role === 'editor' || role === 'viewer') {
    return role;
  }

  return undefined;
}

export class WorkspaceMapper {
  static toDomain(apiWorkspace: ApiWorkspace): Workspace {
    return {
      id: String(apiWorkspace.id),
      name: apiWorkspace.name?.trim() || `Workspace ${apiWorkspace.id}`,
      slug: apiWorkspace.slug,
      description: undefined,
      isActive: apiWorkspace.is_active,
      createdBy: apiWorkspace.created_by,
      createdAt: apiWorkspace.created_at ? new Date(apiWorkspace.created_at) : undefined,
      updatedAt: apiWorkspace.updated_at ? new Date(apiWorkspace.updated_at) : undefined,
      role: normalizeWorkspaceRole(apiWorkspace.role),
    };
  }

  static toMemberDomain(apiMember: ApiWorkspaceMember): WorkspaceMember {
    const resolvedEmail = apiMember.email || apiMember.user_email || 'sin-email@pending.local';
    const isActive = apiMember.is_active ?? true;

    return {
      id: String(apiMember.id ?? apiMember.user ?? apiMember.user_id ?? resolvedEmail),
      workspace: apiMember.workspace !== undefined ? String(apiMember.workspace) : undefined,
      user:
        apiMember.user !== undefined
          ? String(apiMember.user)
          : apiMember.user_id !== undefined
            ? String(apiMember.user_id)
            : undefined,
      username: apiMember.username,
      name: apiMember.username,
      email: resolvedEmail,
      role: normalizeWorkspaceRole(apiMember.role) ?? DEFAULT_MEMBER_ROLE,
      isActive,
      createdAt: apiMember.created_at ? new Date(apiMember.created_at) : undefined,
      updatedAt: apiMember.updated_at ? new Date(apiMember.updated_at) : undefined,
      status: apiMember.status ?? (isActive ? 'active' : 'disabled'),
    };
  }
}
