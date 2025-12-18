/**
 * Mapeadores entre tipos de dominio y tipos de API
 * Migrado desde agent-chat/src/services/agentMapper.ts
 */

import { Agent, ApiAgent, NewAgent, NewApiAgent } from './agent.types';

/**
 * Convierte un ApiAgent (del backend) a un Agent (dominio)
 */
export function mapAgent(apiAgent: ApiAgent): Agent {
  return {
    id: apiAgent.id,
    name: apiAgent.name,
    prompt: apiAgent.prompt,
    integrations: apiAgent.tools,
    type: undefined,
    description: undefined,
    skills: undefined,
    examples: undefined,
    output: undefined,
  };
}

/**
 * Convierte un Agent o NewAgent (dominio) a NewApiAgent (para enviar al backend)
 */
export function mapApiAgent(agent: Agent | NewAgent): NewApiAgent {
  return {
    name: agent.name,
    prompt: agent.prompt,
    tools: agent.integrations || [],
  };
}
