import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { CookieService } from 'ngx-cookie-service';
import { environment } from '../../../environments/environment';
import { QueryClient } from '@tanstack/angular-query-experimental';
import { map, Observable, tap } from 'rxjs';
import { WorkspaceMapper } from '../mappers/workspace.mapper';
import {
  ApiResult,
  ApiWorkspace,
  ApiWorkspaceMember,
  CreateWorkspaceRequest,
  InviteWorkspaceMemberRequest,
  Workspace,
  WorkspaceMember,
} from '../../models/workspace.types';

const DEFAULT_WORKSPACE_ID_HEADER = 'X-Workspace-Id';
const DEFAULT_WORKSPACE_SLUG_HEADER = 'X-Workspace-Slug';
const DEFAULT_WORKSPACE_HEADER_MODE = 'id';
const DEFAULT_WORKSPACES_BASE_PATH = '/api/workspaces';
const DEFAULT_WORKSPACE_COOKIE = 'active_workspace_id';
const DEFAULT_WORKSPACE_HEADER_REQUIRED_PATHS = [
  '/api/chat/',
  '/api/agents/',
  '/api/tools/',
  '/api/flows/',
];

@Injectable({
  providedIn: 'root',
})
export class WorkspaceService {
  private readonly http = inject(HttpClient);
  private readonly cookieService = inject(CookieService);
  private readonly queryClient = inject(QueryClient);

  private readonly basePath =
    environment.workspace?.basePath?.trim() || DEFAULT_WORKSPACES_BASE_PATH;
  private readonly cookieName =
    environment.workspace?.activeWorkspaceCookieName || DEFAULT_WORKSPACE_COOKIE;

  private readonly baseUrl = `${environment.apiUrl}${this.basePath}`;

  private readonly activeWorkspaceIdSignal = signal<string | null>(null);
  private readonly initializedSignal = signal(false);
  private readonly shouldLoadWorkspacesSignal = signal(false);

  readonly workspacesResource = httpResource<ApiResult<ApiWorkspace> | ApiWorkspace[]>(() => {
    if (!this.shouldLoadWorkspacesSignal()) {
      return undefined;
    }

    return {
      url: `${this.baseUrl}/`,
    };
  });

  readonly membersResource = httpResource<ApiResult<ApiWorkspaceMember> | ApiWorkspaceMember[]>(() => {
    if (!this.shouldLoadWorkspacesSignal()) {
      return undefined;
    }

    const workspaceId = this.activeWorkspaceIdSignal();
    if (!workspaceId) {
      return undefined;
    }

    return {
      url: `${this.baseUrl}/${workspaceId}/memberships/`,
    };
  });

  readonly workspaces = computed<Workspace[]>(() => {
    const value = this.safeResourceValue(() => this.workspacesResource.value());
    const items = this.extractArray(value);
    return items.map((workspace) => WorkspaceMapper.toDomain(workspace as ApiWorkspace));
  });

  readonly members = computed<WorkspaceMember[]>(() => {
    const value = this.safeResourceValue(() => this.membersResource.value());
    const items = this.extractArray(value);
    return items.map((member) => WorkspaceMapper.toMemberDomain(member as ApiWorkspaceMember));
  });

  readonly activeWorkspaceId = computed(() => this.activeWorkspaceIdSignal());

  readonly activeWorkspace = computed<Workspace | null>(() => {
    const activeWorkspaceId = this.activeWorkspaceIdSignal();
    if (!activeWorkspaceId) {
      return null;
    }

    return this.workspaces().find((workspace) => workspace.id === activeWorkspaceId) ?? null;
  });

  readonly hasWorkspaces = computed(() => this.workspaces().length > 0);
  readonly isInitializing = computed(() => !this.initializedSignal());

  constructor() {
    const persistedWorkspaceId = this.cookieService.get(this.cookieName) || null;
    this.activeWorkspaceIdSignal.set(persistedWorkspaceId);

    effect(
      () => {
        const workspaces = this.workspaces();
        const activeWorkspaceId = this.activeWorkspaceIdSignal();

        if (!workspaces.length) {
          this.initializedSignal.set(true);
          this.clearActiveWorkspaceCookie();
          this.activeWorkspaceIdSignal.set(null);
          return;
        }

        const hasActiveWorkspace =
          activeWorkspaceId !== null && workspaces.some((workspace) => workspace.id === activeWorkspaceId);

        if (hasActiveWorkspace) {
          this.initializedSignal.set(true);
          return;
        }

        this.setActiveWorkspace(workspaces[0].id, true);
        this.initializedSignal.set(true);
      },
      { allowSignalWrites: true }
    );
  }

  initialize(): void {
    const accessToken = this.cookieService.get('accessToken');
    if (!accessToken) {
      this.initializedSignal.set(true);
      return;
    }

    this.shouldLoadWorkspacesSignal.set(true);
    this.workspacesResource.reload();
    const activeWorkspaceId = this.activeWorkspaceIdSignal();
    if (activeWorkspaceId) {
      this.membersResource.reload();
    }
  }

  setActiveWorkspace(workspaceId: string, invalidateQueries: boolean = true): void {
    if (!workspaceId) {
      return;
    }

    if (this.activeWorkspaceIdSignal() === workspaceId) {
      return;
    }

    this.activeWorkspaceIdSignal.set(workspaceId);
    this.persistActiveWorkspaceCookie(workspaceId);
    this.membersResource.reload();

    if (invalidateQueries) {
      this.queryClient.invalidateQueries();
    }
  }

  clearActiveWorkspace(): void {
    this.activeWorkspaceIdSignal.set(null);
    this.clearActiveWorkspaceCookie();
    this.queryClient.invalidateQueries();
  }

  createWorkspace(payload: CreateWorkspaceRequest): Observable<Workspace> {
    const body: CreateWorkspaceRequest = {
      name: payload.name.trim(),
      description: payload.description?.trim() || undefined,
    };

    return this.http.post<ApiWorkspace>(`${this.baseUrl}/`, body).pipe(
      map((workspace) => WorkspaceMapper.toDomain(workspace)),
      tap((workspace) => {
        this.workspacesResource.reload();
        this.setActiveWorkspace(workspace.id, true);
      })
    );
  }

  inviteMember(workspaceId: string, payload: InviteWorkspaceMemberRequest): Observable<void> {
    const body = {
      user_email: payload.email.trim(),
      role: payload.role,
      is_active: true,
    };

    return this.http.post(`${this.baseUrl}/${workspaceId}/memberships/`, body).pipe(
      tap(() => this.membersResource.reload()),
      map(() => undefined)
    );
  }

  refreshWorkspaces(): void {
    this.workspacesResource.reload();
  }

  refreshMembers(): void {
    this.membersResource.reload();
  }

  workspaceContextHeader(): { name: string; value: string } | null {
    const activeWorkspaceId = this.activeWorkspaceIdSignal();
    if (!activeWorkspaceId) {
      return null;
    }

    const headerMode =
      environment.workspace?.contextHeader === 'slug' ? 'slug' : DEFAULT_WORKSPACE_HEADER_MODE;
    const activeWorkspace = this.activeWorkspace();

    if (headerMode === 'slug' && activeWorkspace?.slug) {
      return {
        name: DEFAULT_WORKSPACE_SLUG_HEADER,
        value: activeWorkspace.slug,
      };
    }

    return {
      name: DEFAULT_WORKSPACE_ID_HEADER,
      value: activeWorkspaceId,
    };
  }

  workspaceHeaderRequiredPaths(): string[] {
    const configured = environment.workspace?.headerRequiredPaths;
    if (!configured?.length) {
      return DEFAULT_WORKSPACE_HEADER_REQUIRED_PATHS;
    }

    return configured.map((path) => path.trim()).filter((path) => path.length > 0);
  }

  private safeResourceValue<T>(reader: () => T | undefined): T | undefined {
    try {
      return reader();
    } catch {
      return undefined;
    }
  }

  private extractArray<T>(value: ApiResult<T> | T[] | undefined): T[] {
    if (!value) {
      return [];
    }

    if (Array.isArray(value)) {
      return value;
    }

    return value.results ?? [];
  }

  private persistActiveWorkspaceCookie(workspaceId: string): void {
    this.cookieService.set(this.cookieName, workspaceId, 30, '/', '', false, 'Lax');
  }

  private clearActiveWorkspaceCookie(): void {
    this.cookieService.delete(this.cookieName, '/');
  }
}
