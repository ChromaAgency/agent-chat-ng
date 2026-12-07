export interface Tool {
  id: number;
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  integration: string | null;
}

export interface ApiTool extends Tool {
  url?: string;
}
