/**
 * Channel types for QuantumCorp Agent Chat
 */

export interface Channel {
  id: string;
  url: string;
  name: string;
  channelType: string;
  channelIntegration: string;
  externalId: string;
  description: string;
  createdAt: Date;
  agent: number;
  accessToken: string;
  flow?: number | null;
}

export interface ApiChannel {
  id: string;
  url: string;
  name: string;
  channel_type: string;
  channel_integration: string;
  external_id: string;
  description: string;
  created_at: string;
  agent: number;
  access_token: string;
  flow?: number | null;
}

export interface NewChannel {
  name: string;
  channelType: string;
  channelIntegration: string;
  externalId: string;
  description: string;
  agent: number;
  accessToken: string;
}

export interface UpdateChannel extends NewChannel {
  id: string;
}

export interface ApiResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
