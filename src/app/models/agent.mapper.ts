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
    translate_to_user_language: apiAgent.translate_to_user_language,
    guardrails_enabled: apiAgent.guardrails_enabled,
    input_guardrail_instructions: apiAgent.input_guardrail_instructions,
    output_guardrail_instructions: apiAgent.output_guardrail_instructions,
    sensitive_topic_response: apiAgent.sensitive_topic_response,
    low_confidence_response: apiAgent.low_confidence_response,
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
    translate_to_user_language: agent.translate_to_user_language,
    guardrails_enabled: agent.guardrails_enabled,
    input_guardrail_instructions: agent.input_guardrail_instructions,
    output_guardrail_instructions: agent.output_guardrail_instructions,
    sensitive_topic_response: agent.sensitive_topic_response,
    low_confidence_response: agent.low_confidence_response,
  };
}
