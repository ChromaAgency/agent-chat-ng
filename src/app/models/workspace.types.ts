export interface Workspace {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  isActive?: boolean;
  createdBy?: number | string;
  createdAt?: Date;
  updatedAt?: Date;
  role?: WorkspaceRole;
}

export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'viewer';

export interface ApiWorkspace {
  id: string | number;
  name?: string;
  slug?: string;
  is_active?: boolean;
  created_by?: number | string;
  created_at?: string;
  updated_at?: string;
  role?: WorkspaceRole;
}

export interface WorkspaceMember {
  id: string;
  workspace?: string;
  user?: string;
  username?: string;
  name?: string;
  email: string;
  role: WorkspaceRole;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  status?: 'active' | 'invited' | 'disabled';
}

export interface ApiWorkspaceMember {
  id?: string | number;
  workspace?: string | number;
  user?: string | number;
  username?: string;
  user_id?: string | number;
  email?: string;
  user_email?: string;
  role?: WorkspaceRole;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  status?: 'active' | 'invited' | 'disabled';
}

export interface CreateWorkspaceRequest {
  name: string;
  description?: string;
}

export interface InviteWorkspaceMemberRequest {
  email: string;
  role: WorkspaceRole;
}

export interface ApiResult<T> {
  results: T[];
  count: number;
  next: string | null;
  previous: string | null;
}
