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
  translate_to_user_language?: boolean;
  guardrails_enabled?: boolean;
  input_guardrail_instructions?: string;
  output_guardrail_instructions?: string;
  sensitive_topic_response?: string;
  low_confidence_response?: string;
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
  translate_to_user_language?: boolean;
  guardrails_enabled?: boolean;
  input_guardrail_instructions?: string;
  output_guardrail_instructions?: string;
  sensitive_topic_response?: string;
  low_confidence_response?: string;
}

/**
 * Tipos de API - Representación del backend
 */
export interface NewApiAgent {
  name: string;
  prompt: string;
  tools: number[];
  translate_to_user_language?: boolean;
  guardrails_enabled?: boolean;
  input_guardrail_instructions?: string;
  output_guardrail_instructions?: string;
  sensitive_topic_response?: string;
  low_confidence_response?: string;
}

export interface ApiAgent extends NewApiAgent {
  id: string;
}

export interface AgentPromptMetadata {
  id: string;
  name: string;
}

export interface AgentPromptRequest {
  input: string;
  thread_id?: string;
}

export interface ApiAgentPromptResponse {
  id: string;
  name: string;
  input: string;
  response: unknown;
  response_id?: string;
}

export interface AgentPromptResponse {
  id: string;
  name: string;
  input: string;
  response: string;
  response_id?: string;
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
