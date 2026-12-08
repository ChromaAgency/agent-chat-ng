/**
 * Flow types for QuantumCorp Agent Chat
 * API: separate endpoints for flows, nodes, and edges
 */

export type NodeType = 'message' | 'condition' | 'action' | 'agent';

// ---- Domain models ----

export interface Flow {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type FlowSessionStatus = 'active' | 'waiting' | 'completed' | 'agent_handoff';

export interface FlowSession {
  id: number;
  flow: number;
  thread: number;
  currentNode: number | null;
  status: FlowSessionStatus;
  variables: Record<string, unknown>;
  startedAt: Date;
  updatedAt: Date;
}

/** Canvas node — has a localId for canvas tracking before server assigns an integer id */
export interface CanvasNode {
  localId: string;        // UUID, used as canvas key
  serverId?: number;      // set once saved to server
  nodeType: NodeType;
  label: string;
  config: Record<string, unknown>;
  position: { x: number; y: number };
  isEntry: boolean;
  isDirty: boolean;
  isNew: boolean;
}

/** Canvas edge — references nodes by localId */
export interface CanvasEdge {
  localId: string;
  serverId?: number;
  sourceLocalId: string;
  targetLocalId: string;
  conditionBranch: string;
  order: number;
  isDirty: boolean;
  isNew: boolean;
}

// ---- API wire types ----

export interface ApiFlow {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiFlowNode {
  id?: number;
  flow?: number;
  node_type: NodeType;
  label: string;
  config: Record<string, unknown>;
  position_x: number;
  position_y: number;
  is_entry: boolean;
}

export interface ApiFlowEdge {
  id?: number;
  flow?: number;
  source_node: number;
  target_node: number;
  condition_branch: string;
  order: number;
}

export interface ApiFlowSession {
  id: number;
  flow: number;
  thread: number;
  current_node: number | null;
  status: FlowSessionStatus;
  variables: Record<string, unknown>;
  started_at: string;
  updated_at: string;
}

export interface NewFlow {
  name: string;
  description: string;
  isActive: boolean;
}

export interface ApiResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ---- Node config schemas ----

export interface InteractiveButton {
  id: string;
  title: string;
}

export interface InteractiveListRow {
  id: string;
  title: string;
  description?: string;
}

export interface InteractiveListSection {
  title?: string;
  rows: InteractiveListRow[];
}

export interface InteractiveConfig {
  kind: 'buttons' | 'list';
  buttons?: InteractiveButton[];
  list?: {
    button_label: string;
    sections: InteractiveListSection[];
  };
}

export interface MessageConfig {
  message_type: 'text' | 'image' | 'audio' | 'video' | 'document';
  content: string;
  wait_for_response: boolean;
  media_url: string;
  /** WhatsApp reply buttons / list; other channels get numbered text fallback */
  interactive?: InteractiveConfig | null;
}

export interface ConditionRule {
  variable: string;
  operator: string;
  value: string;
}

export interface ConditionBranch {
  branch_id: string;
  conditions: ConditionRule[];
  logic: 'AND' | 'OR';
}

export interface ConditionConfig {
  branches: ConditionBranch[];
  default_branch: string;
}

export interface SetVariableConfig {
  action_type: 'set_variable';
  scope: 'session' | 'user';
  key: string;
  value: string;
}

export interface HttpResponseMapEntry {
  /** Dotted path into JSON body, e.g. data.balance */
  path: string;
  /** Session/user variable target, e.g. session.variables.deuda */
  variable: string;
}

export interface HttpRequestConfig {
  action_type: 'http_request';
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  headers: Record<string, string>;
  body: string;
  response_variable: string;
  timeout_seconds: number;
  /** Map JSON fields into session vars; edges use success | error */
  response_map?: HttpResponseMapEntry[];
}

export interface AgentConfig {
  agent_mode: 'transfer_full' | 'single_response';
  agent_id: number | null;
  response_variable?: string;
}

// ---- Node type definitions (palette) ----

export interface NodeTypeDef {
  type: NodeType;
  label: string;
  icon: string;
  colorClass: string;
  defaultConfig: Record<string, unknown>;
  defaultLabel: string;
}

export const NODE_TYPE_DEFS: NodeTypeDef[] = [
  {
    type: 'message',
    label: 'Mensaje',
    icon: 'lucideMessageSquare',
    // ponytail: Stitch primary tint (no candy blue)
    colorClass: 'bg-primary/10 text-primary border-primary/25',
    defaultConfig: {
      message_type: 'text',
      content: '',
      wait_for_response: true,
      media_url: '',
      interactive: null,
    },
    defaultLabel: 'Enviar mensaje',
  },
  {
    type: 'condition',
    label: 'Condición',
    icon: 'lucideGitBranch',
    colorClass: 'bg-muted text-[var(--qa-navy-ink)] border-border',
    defaultConfig: {
      branches: [{ branch_id: 'branch_0', conditions: [{ variable: '{{message}}', operator: 'contains', value: '' }], logic: 'AND' }],
      default_branch: 'default',
    },
    defaultLabel: 'Condición',
  },
  {
    type: 'action',
    label: 'Acción',
    icon: 'lucideZap',
    // --secondary is near-white in Stitch light; use accent teal so the chip is visible
    colorClass: 'bg-accent text-accent-foreground border-[#6bd8cb]',
    defaultConfig: { action_type: 'set_variable', scope: 'session', key: '', value: '' },
    defaultLabel: 'Ejecutar acción',
  },
  {
    type: 'agent',
    label: 'Agente IA',
    icon: 'lucideBot',
    colorClass: 'bg-[var(--qa-navy-ink)]/10 text-[var(--qa-navy-ink)] border-[var(--qa-navy-ink)]/20',
    defaultConfig: { agent_mode: 'transfer_full', agent_id: null },
    defaultLabel: 'Delegar a agente',
  },
];

export const CONDITION_OPERATORS = [
  { value: 'equals', label: 'es igual a' },
  { value: 'not_equals', label: 'no es igual a' },
  { value: 'contains', label: 'contiene' },
  { value: 'not_contains', label: 'no contiene' },
  { value: 'starts_with', label: 'empieza con' },
  { value: 'ends_with', label: 'termina con' },
  { value: 'greater_than', label: 'mayor que' },
  { value: 'less_than', label: 'menor que' },
  { value: 'is_empty', label: 'está vacío' },
  { value: 'is_not_empty', label: 'no está vacío' },
];
