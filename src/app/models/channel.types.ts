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
  webEmbedSnippet?: string;
  creator?: number | string;
  agent?: number | string;
  accessToken: string;
  flow?: number | null;
  webConfig?: WebChannelConfig | null;
  whatsappBusinessAccountId?: string;
  whatsappPhoneNumberId?: string;
  whatsappStatus?: WhatsAppConnectionStatus;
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
  web_embed_snippet?: string | null;
  creator?: number | string | null;
  agent?: number | string | null;
  access_token: string;
  flow?: number | null;
  web_config?: ApiWebChannelConfig | null;
  whatsapp_business_account_id?: string;
  whatsapp_phone_number_id?: string;
  whatsapp_status?: WhatsAppConnectionStatus;
}

export interface NewChannel {
  name: string;
  channelType: string;
  channelIntegration: string;
  externalId: string;
  description: string;
  creator?: number | string;
  agent?: number | string;
  accessToken: string;
  flow?: number | null;
  webConfig?: WebChannelConfig | null;
}

export interface UpdateChannel extends NewChannel {
  id: string;
}

export interface WebChannelConfig {
  allowedDomains?: string[];
}

export interface ApiWebChannelConfig {
  allowed_domains?: string[];
}

export interface ApiWebChannelSnippet {
  snippet?: string;
  javascript_snippet?: string;
  embed_code?: string;
  script_url?: string;
  channel_key?: string;
  installation_url?: string;
}

export interface WebChannelSnippet {
  snippet: string;
  scriptUrl?: string;
  channelKey?: string;
  installationUrl?: string;
}

export interface WebChatSessionInitRequest {
  accessToken: string;
  visitorId: string;
}

export interface ApiWebChatSessionInitRequest {
  access_token: string;
  visitor_id: string;
}

export interface WebChatSessionInitResponse {
  threadId: string;
  participantId: string;
  token: string;
}

export interface ApiWebChatSessionInitResponse {
  thread_id: string;
  participant_id: string;
  token: string;
}

export type WhatsAppConnectionStatus = 'idle' | 'pending' | 'connected' | 'error';

export interface WhatsAppEmbeddedSignupStart {
  authorizationUrl: string;
  state?: string;
}

export interface WhatsAppEmbeddedSignupContext {
  channelId: string;
  state?: string;
  createdAt: string;
}

export interface WhatsAppEmbeddedSignupCompletePayload {
  code: string;
  state?: string;
  channelId?: string;
}

export interface WhatsAppEmbeddedSignupResult {
  status: WhatsAppConnectionStatus;
  channelId?: string;
  externalId?: string;
  businessAccountId?: string;
  phoneNumberId?: string;
}

export const WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY = 'qc_whatsapp_signup_context';

export interface ApiResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
