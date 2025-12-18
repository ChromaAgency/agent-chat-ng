import { Injectable, inject, resource, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Agent, ApiAgent, ApiResult, NewAgent } from '../../models/agent.types';
import { mapAgent, mapApiAgent } from '../../models/agent.mapper';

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

  /**
   * Signal que controla el agentId para obtener un agente específico
   */
  readonly agentIdRequest = signal<string | null>(null);

  /**
   * Signal que controla cuando refrescar la lista de agentes
   */
  readonly refreshTrigger = signal<number>(0);
  readonly agentResults = signal<Agent[]>([]);

  /**
   * Resource para obtener la lista de todos los agentes
   * Se recarga automáticamente cuando cambia refreshTrigger
   */
  readonly agentsResource = resource({
    loader: async ({ abortSignal }) => {
      // Suscribirse al trigger para recargar
      this.refreshTrigger();

      const response = await this.http.get<ApiResult<ApiAgent>>(`${this.baseUrl}/`);
      response.subscribe({
        next: (d) => {
                const data: ApiResult<ApiAgent> = d;
                this.agentResults.set(data.results.map(mapAgent));
            },
        error: (err) => {
          throw new Error(`Error al obtener agentes: ${err.message}`);
        },
      });

      
    },
  });

  /**
   * Resource para obtener un agente específico por ID
   * Se actualiza automáticamente cuando cambia agentIdRequest
   */
  readonly agentResource = resource({
    loader: async ({ abortSignal }) => {
      const id = this.agentIdRequest();

      if (!id) {
        return null;
      }

      const response = await fetch(`${this.baseUrl}/${id}/`, {
        headers: this.getHeaders(),
        signal: abortSignal,
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Agente no encontrado');
        }
        throw new Error('Error al obtener el agente');
      }

      const data: ApiAgent = await response.json();
      return mapAgent(data);
    },
  });

  /**
   * Crea un nuevo agente
   */
  async createAgent(agent: NewAgent): Promise<Agent> {
    const apiAgent = mapApiAgent(agent);

    const response = await fetch(`${this.baseUrl}/`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(apiAgent),
    });

    if (!response.ok) {
      throw new Error('Error al crear agente, contacte un administrador');
    }

    const data: ApiAgent = await response.json();
    const newAgent = mapAgent(data);

    // Refrescar la lista de agentes
    this.refreshTrigger.update((v) => v + 1);

    return newAgent;
  }

  /**
   * Actualiza un agente existente
   */
  async updateAgent(agent: Agent): Promise<Agent> {
    const apiAgent = mapApiAgent(agent);

    const response = await fetch(`${this.baseUrl}/${agent.id}/`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(apiAgent),
    });

    if (!response.ok) {
      throw new Error('Error al actualizar agente, contacte un administrador');
    }

    const data: ApiAgent = await response.json();
    const updatedAgent = mapAgent(data);

    // Refrescar la lista de agentes
    this.refreshTrigger.update((v) => v + 1);

    return updatedAgent;
  }

  /**
   * Elimina un agente
   */
  async deleteAgent(agentId: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/${agentId}/`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Error al eliminar agente');
    }

    // Refrescar la lista de agentes
    this.refreshTrigger.update((v) => v + 1);
  }

  /**
   * Obtiene los headers necesarios para las peticiones
   * (el token se agrega automáticamente por el interceptor)
   */
  private getHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
    };
  }

  /**
   * Método helper para cargar un agente específico
   */
  loadAgent(agentId: string): void {
    this.agentIdRequest.set(agentId);
  }

  /**
   * Método helper para limpiar el agente actual
   */
  clearAgent(): void {
    this.agentIdRequest.set(null);
  }

  /**
   * Método helper para refrescar la lista de agentes
   */
  refreshAgents(): void {
    this.refreshTrigger.update((v) => v + 1);
  }
}
