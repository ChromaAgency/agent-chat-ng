import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { EMPTY, Observable, expand, map, of, reduce, switchMap } from 'rxjs';
import { ApiResult } from '../../models/agent.types';
import { ApiTool, Tool, ToolPatchPayload, ToolWritePayload } from '../../models/tool.types';

@Injectable({
  providedIn: 'root',
})
export class ToolService {
  private readonly http = inject(HttpClient);
  // ponytail: ToolViewSet lives on the shared /api/ router as /api/tools/, not under /api/agents/
  private readonly baseUrl = `${environment.apiUrl}/api/tools`;

  getTools(): Observable<Tool[]> {
    return this.http.get<ApiResult<ApiTool> | ApiTool[]>(`${this.baseUrl}/`).pipe(
      switchMap((response) => {
        if (Array.isArray(response)) {
          return of(response);
        }

        return this.flattenPaginatedTools(response);
      }),
      map((tools) => tools.map((tool) => this.mapTool(tool)))
    );
  }

  getToolById(id: string | number): Observable<Tool> {
    return this.http.get<ApiTool>(`${this.baseUrl}/${id}/`).pipe(map((tool) => this.mapTool(tool)));
  }

  createTool(payload: ToolWritePayload): Observable<Tool> {
    return this.http.post<ApiTool>(`${this.baseUrl}/`, payload).pipe(map((tool) => this.mapTool(tool)));
  }

  updateTool(id: string | number, payload: ToolWritePayload): Observable<Tool> {
    return this.http.put<ApiTool>(`${this.baseUrl}/${id}/`, payload).pipe(map((tool) => this.mapTool(tool)));
  }

  patchTool(id: string | number, payload: ToolPatchPayload): Observable<Tool> {
    return this.http.patch<ApiTool>(`${this.baseUrl}/${id}/`, payload).pipe(map((tool) => this.mapTool(tool)));
  }

  deleteTool(id: string | number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`);
  }

  private flattenPaginatedTools(firstPage: ApiResult<ApiTool>): Observable<ApiTool[]> {
    return of(firstPage).pipe(
      expand((page) => (page.next ? this.http.get<ApiResult<ApiTool>>(page.next) : EMPTY)),
      map((page) => page.results ?? []),
      reduce((all, results) => [...all, ...results], [] as ApiTool[])
    );
  }

  private mapTool(tool: ApiTool): Tool {
    return {
      id: tool.id,
      url: tool.url,
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters ?? {},
      integration: tool.integration ?? null,
      workspace: tool.workspace,
    };
  }
}
