export const TOOL_INTEGRATIONS = [
  'openmeteo_weather',
  'openmeteo_forecast',
  'get_chroma_properties',
  'make_property_appointment',
  'get_cal_appointment_slots',
  'get_place_details',
  'get_near_places_to_visit',
  'get_tavility_search_tool',
  'get_tavility_search_tourism_itinerary_tool',
  'get_tavility_search_tourism_itinerary_W_days_budget_tool',
  'generate_itinerary_vector_store',
] as const;

export type ToolIntegration = (typeof TOOL_INTEGRATIONS)[number];

export interface Tool {
  id: number;
  url?: string;
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  integration: ToolIntegration | null;
  workspace?: number;
}

export interface ApiTool {
  id: number;
  url?: string;
  name: string;
  description: string;
  parameters: Record<string, unknown> | null;
  integration: ToolIntegration | null;
  workspace?: number;
}

export interface ToolWritePayload {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  integration: ToolIntegration | null;
}

export interface ToolPatchPayload extends Partial<ToolWritePayload> {}
