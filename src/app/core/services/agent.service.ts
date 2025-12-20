import { Injectable, computed, inject, resource, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Agent, ApiAgent, ApiResult, NewAgent } from '../../models/agent.types';
import { mapAgent, mapApiAgent } from '../../models/agent.mapper';
import { map, Observable } from 'rxjs';

/**
 * Servicio de Agentes usando la nueva API httpResource de Angular
 * Migrado desde agentService.ts con React Query
 */
@Injectable({
  providedIn: 'root',
  
})
export class AgentService {
    http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/agents`;

  /**
   * Signal que controla el agentId para obtener un agente específico
   */
  private readonly agentId = signal<string | null>(null);

  /**
   * Signal que controla cuando refrescar la lista de agentes
   */
  readonly agentResults = signal<Agent[]>([]);

  readonly agentsResource = httpResource<ApiResult<ApiAgent>>(()=>({
    url: this.baseUrl ,
  }));
  readonly agents = computed<Agent[]>(() => {
    const apiAgentsRes = this.agentsResource.value()
    const apiAgents = apiAgentsRes?.results ;
    if (!apiAgents) return [];
    return apiAgents.map(mapAgent) || [];
  });

  readonly agent = computed<Agent | null>(() => {
    const apiAgent = this.agentResource.value()
    if (!apiAgent) return null;
    return mapAgent(apiAgent);
  });
  readonly agentResource = httpResource<ApiAgent>(()=>({
    url: `${this.baseUrl}/${this.agentId()}`,
  }));



  loadAgent(agentId: string): void {
    this.agentId.set(agentId);
    this.agentResource.reload();
  }

  resetAgent(): void {
    this.agentId.set(null);
    this.agentResource.reload();
  } 

  getAgent(): Observable<Agent> {
    return this.http.get<ApiAgent>(`${this.baseUrl}/${this.agentId()}`).pipe(
      map((apiAgent) => mapAgent(apiAgent))
    ) ;
  }

  getAgents(): Observable<Agent[]> {
    return this.http.get<ApiResult<ApiAgent>>(`${this.baseUrl}/`).pipe(
      map((apiResult) => apiResult.results.map(mapAgent))
    ) ;
  }

  /**
   * Crea un nuevo agente
   */
  async createAgent(agent: NewAgent) {
    const apiAgent = mapApiAgent(agent);

    const response = await this.http.post<ApiAgent>(`${this.baseUrl}/`, apiAgent);
     response.subscribe({
        next: (data) => {
            const newAgent = mapAgent(data);
            this.loadAgent(newAgent.id);
        },
        error: (err) => {
            throw new Error('Error al crear agente, contacte un administrador');
        },
        complete: () => {
            this.agentsResource.reload();
        }
     })
     return response;
  }

  /**
   * Actualiza un agente existente
   */
  async updateAgent(agent: Agent): Promise<Observable<ApiAgent>> {
    const apiAgent = mapApiAgent(agent);
    const response = await this.http.put<ApiAgent>(`${this.baseUrl}/${this.agentId()}/`, apiAgent);
     response.subscribe({
        next: (data) => {
            const updatedAgent = mapAgent(data as ApiAgent);
            this.loadAgent(updatedAgent.id);
        },
        error: (err) => {
            throw new Error('Error al actualizar agente, contacte un administrador');
        },
        complete: () => {
            this.agentResource.reload();
            this.agentsResource.reload();
        }
     })
     return response;

    
  }

  /**
   * Elimina un agente
   */
  async deleteAgent(agentId: string): Promise<Observable<any>> {
    const response = await this.http.delete(`${this.baseUrl}/${agentId}/`);
    response.subscribe({
        next: () => {
            this.resetAgent();
        },
        error: (err) => {
            throw new Error('Error al eliminar agente, contacte un administrador');
        }
     })
    return response;
  }


}
