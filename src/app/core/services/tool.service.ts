import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, expand, map, reduce } from 'rxjs';
import { ApiResult } from '../../models/agent.types';
import { ApiTool, Tool } from '../../models/tool.types';

@Injectable({
  providedIn: 'root',
})
export class ToolService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/tools/`;

  getTools(): Observable<Tool[]> {
    return this.http.get<ApiResult<ApiTool>>(this.baseUrl).pipe(
      expand((page) => (page.next ? this.http.get<ApiResult<ApiTool>>(page.next) : [])),
      map((page) => page.results ?? []),
      reduce((all, results) => [...all, ...results], [] as ApiTool[]),
      map((tools) => tools.map((tool) => this.mapTool(tool)))
    );
  }

  private mapTool(tool: ApiTool): Tool {
    return {
      id: tool.id,
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters ?? {},
      integration: tool.integration ?? null,
    };
  }
}
