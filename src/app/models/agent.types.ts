/**
 * Tipos de dominio para el módulo de Agentes
 * Migrado desde agent-chat/src/services/agent.d.ts
 */

export interface NewAgent {
  name: string;
  type?: string;
  description?: string;
  skills?: string;
  examples?: string;
  output?: string;
  prompt: string;
  integrations?: number[];
}

export interface Agent extends NewAgent {
  id: string;
}

export interface UpdateAgent {
  name: string;
  type?: string;
  description?: string;
  skills?: string;
  examples?: string;
  output?: string;
  prompt: string;
  integrations?: string[];
}

/**
 * Tipos de API - Representación del backend
 */
export interface NewApiAgent {
  name: string;
  prompt: string;
  tools: number[];
}

export interface ApiAgent extends NewApiAgent {
  id: string;
}

/**
 * Tipo genérico para resultados paginados de la API
 */
export interface ApiResult<T> {
  results: T[];
  count: number;
  next: string | null;
  previous: string | null;
}
