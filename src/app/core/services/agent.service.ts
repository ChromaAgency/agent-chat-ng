import { Injectable, computed, inject } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  Agent,
  AgentPromptMetadata,
  AgentPromptRequest,
  AgentPromptResponse,
  ApiAgent,
  ApiAgentPromptResponse,
  ApiResult,
  NewAgent,
} from '../../models/agent.types';
import { mapAgent, mapApiAgent } from '../../models/agent.mapper';
import { map, Observable, tap } from 'rxjs';

/**
 * Servicio de Agentes usando la nueva API httpResource de Angular
 * Migrado desde agentService.ts con React Query
 */
@Injectable({
  providedIn: 'root',
  
})
export class AgentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/agents`;

  readonly agentsResource = httpResource<ApiResult<ApiAgent>>(() => ({
    url: `${this.baseUrl}/`,
  }));

  readonly agents = computed<Agent[]>(() => {
    const apiAgentsRes = this.agentsResource.value();
    const apiAgents = apiAgentsRes?.results;
    if (!apiAgents) return [];
    return apiAgents.map(mapAgent);
  });

  getAgentById(agentId: string): Observable<Agent> {
    return this.http
      .get<ApiAgent>(`${this.baseUrl}/${agentId}/`)
      .pipe(map((apiAgent) => mapAgent(apiAgent)));
  }

  getAgents(): Observable<Agent[]> {
    return this.http.get<ApiResult<ApiAgent> | ApiAgent[]>(`${this.baseUrl}/`).pipe(
      map((apiResult) => (Array.isArray(apiResult) ? apiResult : apiResult.results ?? [])),
      map((items) => items.map(mapAgent))
    );
  }

  createAgent(agent: NewAgent): Observable<Agent> {
    const apiAgent = mapApiAgent(agent);

    return this.http.post<ApiAgent>(`${this.baseUrl}/`, apiAgent).pipe(
      map((createdAgent) => mapAgent(createdAgent)),
      tap(() => this.agentsResource.reload())
    );
  }

  updateAgent(agent: NewAgent & { id: string }): Observable<Agent> {
    const apiAgent = mapApiAgent(agent);
    return this.http.put<ApiAgent>(`${this.baseUrl}/${agent.id}/`, apiAgent).pipe(
      map((updatedAgent) => mapAgent(updatedAgent)),
      tap(() => this.agentsResource.reload())
    );
  }

  deleteAgent(agentId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${agentId}/`).pipe(
      tap(() => this.agentsResource.reload())
    );
  }

  getPromptMetadata(agentId: string): Observable<AgentPromptMetadata> {
    return this.http.get<AgentPromptMetadata>(`${this.baseUrl}/${agentId}/prompt`);
  }

  sendPrompt(agentId: string, payload: AgentPromptRequest): Observable<AgentPromptResponse> {
    return this.http
      .post<ApiAgentPromptResponse>(`${this.baseUrl}/${agentId}/prompt`, payload)
      .pipe(map((response) => this.mapPromptResponse(response)));
  }

  private mapPromptResponse(response: ApiAgentPromptResponse): AgentPromptResponse {
    return {
      id: response.id,
      name: response.name,
      input: response.input,
      response: this.normalizePromptResponse(response.response),
      response_id: response.response_id,
    };
  }

  private normalizePromptResponse(value: unknown): string {
    if (typeof value === 'string') {
      return value;
    }

    if (Array.isArray(value)) {
      return value
        .map((item) =>
          typeof item === 'string'
            ? item
            : JSON.stringify(item)
        )
        .join('\n');
    }

    if (value === null || value === undefined) {
      return '';
    }

    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }

    return String(value);
  }

}
