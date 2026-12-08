export interface AgentChannelConfig {
  id: number;
  agent: number;
  enabled: boolean;
  draft: VoiceDraft;
  publishedDraft?: VoiceDraft | null;
  updatedAt?: string;
}

export interface VoiceDraft {
  overlayPrompt?: string;
  voiceName?: string;
  voiceLanguage?: string;
  voiceStyle?: string;
  tools?: VoiceToolDraft[];
  flowSteps?: VoiceFlowStepDraft[];
  analysisNotes?: string;
  advancedConfig?: string;
}

export interface VoiceToolDraft {
  name: string;
  description?: string;
  payload?: string;
}

export interface VoiceFlowStepDraft {
  title: string;
  instruction?: string;
}

export interface PublishVoiceDraftResponse {
  published: boolean;
  versionId?: number;
}

export interface VoiceVersion {
  id: number;
  summary?: string;
  createdAt: string;
  createdBy?: string;
}

export interface WebTestSession {
  conversationId: number;
  serverUrl: string;
  token: string;
  roomName: string;
}

export interface VoiceConversationListItem {
  id: number;
  agentId?: number;
  contact?: string;
  status?: string;
  lastMessage?: string;
  updatedAt?: string;
}

export interface VoiceConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  timestamp?: string;
}

export interface VoiceConversationDetail extends VoiceConversationListItem {
  transcript?: string;
  messages: VoiceConversationMessage[];
}

export interface VoiceWebhook {
  id: number;
  name: string;
  url: string;
  events: string[];
  enabled: boolean;
}

export interface VoiceWebhookWritePayload {
  name: string;
  url: string;
  events: string[];
  enabled: boolean;
}

export interface VoiceApiKey {
  id: number;
  name: string;
  createdAt?: string;
  lastUsedAt?: string | null;
}

export interface VoiceApiKeyCreatePayload {
  name: string;
}

export interface VoiceApiKeyCreateResponse {
  id: number;
  name: string;
  secret: string;
}
