import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { map, Observable } from 'rxjs';
import {
  AgentChannelConfig,
  PublishVoiceDraftResponse,
  VoiceApiKey,
  VoiceApiKeyCreatePayload,
  VoiceApiKeyCreateResponse,
  VoiceConversationDetail,
  VoiceConversationListItem,
  VoiceDraft,
  VoiceVersion,
  VoiceWebhook,
  VoiceWebhookWritePayload,
  WebTestSession,
} from '../../models/voice.types';

interface ApiResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

@Injectable({
  providedIn: 'root',
})
export class VoiceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = this.resolveVoiceBaseUrl();

  enableVoice(agentId: number): Observable<AgentChannelConfig> {
    return this.http.post<AgentChannelConfig>(
      `${this.baseUrl}/agents/${agentId}/channel-configs/`,
      {}
    );
  }

  getVoiceConfig(agentId: number): Observable<AgentChannelConfig> {
    return this.http.get<AgentChannelConfig>(
      `${this.baseUrl}/agents/${agentId}/channel-configs/voice/`
    );
  }

  patchDraft(agentId: number, body: Partial<VoiceDraft>): Observable<AgentChannelConfig> {
    return this.http.patch<AgentChannelConfig>(
      `${this.baseUrl}/agents/${agentId}/channel-configs/voice/`,
      body
    );
  }

  publish(agentId: number, summary?: string): Observable<PublishVoiceDraftResponse> {
    return this.http.post<PublishVoiceDraftResponse>(
      `${this.baseUrl}/agents/${agentId}/channel-configs/voice/publish/`,
      {
        summary: summary?.trim() || undefined,
      }
    );
  }

  listVersions(agentId: number): Observable<VoiceVersion[]> {
    return this.http
      .get<ApiResult<VoiceVersion> | VoiceVersion[]>(
        `${this.baseUrl}/agents/${agentId}/channel-configs/voice/versions/`
      )
      .pipe(map((value) => (Array.isArray(value) ? value : value.results ?? [])));
  }

  restoreVersion(agentId: number, versionId: number): Observable<AgentChannelConfig> {
    return this.http.post<AgentChannelConfig>(
      `${this.baseUrl}/agents/${agentId}/channel-configs/voice/versions/${versionId}/restore/`,
      {}
    );
  }

  startWebTest(agentId: number): Observable<WebTestSession> {
    return this.http.post<WebTestSession>(`${this.baseUrl}/agents/${agentId}/test/web/`, {});
  }

  listConversations(): Observable<VoiceConversationListItem[]> {
    return this.http
      .get<ApiResult<VoiceConversationListItem> | VoiceConversationListItem[]>(
        `${this.baseUrl}/conversations/`
      )
      .pipe(map((value) => (Array.isArray(value) ? value : value.results ?? [])));
  }

  getConversation(id: number | string): Observable<VoiceConversationDetail> {
    return this.http.get<VoiceConversationDetail>(`${this.baseUrl}/conversations/${id}/`);
  }

  listWebhooks(): Observable<VoiceWebhook[]> {
    return this.http
      .get<ApiResult<VoiceWebhook> | VoiceWebhook[]>(`${this.baseUrl}/webhooks/`)
      .pipe(map((value) => (Array.isArray(value) ? value : value.results ?? [])));
  }

  createWebhook(payload: VoiceWebhookWritePayload): Observable<VoiceWebhook> {
    return this.http.post<VoiceWebhook>(`${this.baseUrl}/webhooks/`, payload);
  }

  updateWebhook(id: number | string, payload: Partial<VoiceWebhookWritePayload>): Observable<VoiceWebhook> {
    return this.http.patch<VoiceWebhook>(`${this.baseUrl}/webhooks/${id}/`, payload);
  }

  deleteWebhook(id: number | string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/webhooks/${id}/`);
  }

  listApiKeys(): Observable<VoiceApiKey[]> {
    return this.http
      .get<ApiResult<VoiceApiKey> | VoiceApiKey[]>(`${this.baseUrl}/api-keys/`)
      .pipe(map((value) => (Array.isArray(value) ? value : value.results ?? [])));
  }

  createApiKey(payload: VoiceApiKeyCreatePayload): Observable<VoiceApiKeyCreateResponse> {
    return this.http.post<VoiceApiKeyCreateResponse>(`${this.baseUrl}/api-keys/`, payload);
  }

  private resolveVoiceBaseUrl(): string {
    const normalizedApiUrl = environment.apiUrl.replace(/\/$/, '');
    return `${normalizedApiUrl}/api/voice`;
  }
}
