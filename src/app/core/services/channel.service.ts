import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ChannelMapper } from '../mappers/channel.mapper';
import {
  type ApiWebChatSessionInitResponse,
  type ApiChannel,
  type ApiWebChannelSnippet,
  type ApiResult,
  type Channel,
  type NewChannel,
  type UpdateChannel,
  type WebChatSessionInitRequest,
  type WebChatSessionInitResponse,
  type WebChannelSnippet,
  type WhatsAppEmbeddedSignupCompletePayload,
  type WhatsAppEmbeddedSignupResult,
  type WhatsAppEmbeddedSignupStart,
} from '../../models/channel.types';
import { firstValueFrom, map, Observable, tap } from 'rxjs';

/**
 * ChannelService - CRUD operations using httpResource
 * Follows the same pattern as AgentService
 */
@Injectable({
  providedIn: 'root',
})
export class ChannelService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/chat/channels`;

  /**
   * Signal que controla el channelId para obtener un canal específico
   */
  private readonly channelId = signal<string | null>(null);

  /**
   * Resource para obtener todos los canales
   */
  readonly channelsResource = httpResource<ApiResult<ApiChannel>>(() => ({
    url: `${this.baseUrl}/`,
  }));

  readonly channels = computed<Channel[]>(() => {
    const apiChannelsRes = this.channelsResource.value();
    const apiChannels = apiChannelsRes?.results;
    if (!apiChannels) return [];
    return apiChannels.map(ChannelMapper.toDomain) || [];
  });

  /**
   * Resource para obtener un canal específico
   */
  readonly channelResource = httpResource<ApiChannel>(() => {
    const channelId = this.channelId();
    if (!channelId) {
      return undefined;
    }

    return {
      url: `${this.baseUrl}/${channelId}/`,
    };
  });

  readonly channel = computed<Channel | null>(() => {
    const apiChannel = this.channelResource.value();
    if (!apiChannel) return null;
    return ChannelMapper.toDomain(apiChannel);
  });

  loadChannel(channelId: string): void {
    this.channelId.set(channelId);
    this.channelResource.reload();
  }

  resetChannel(): void {
    this.channelId.set(null);
    this.channelResource.reload();
  }

  getChannel(): Observable<Channel> {
    return this.http.get<ApiChannel>(`${this.baseUrl}/${this.channelId()}/`).pipe(
      map((apiChannel) => ChannelMapper.toDomain(apiChannel))
    );
  }

  getChannelById(channelId: string): Observable<Channel> {
    return this.http
      .get<ApiChannel>(`${this.baseUrl}/${channelId}/`)
      .pipe(map((apiChannel) => ChannelMapper.toDomain(apiChannel)));
  }

  getChannels(): Observable<Channel[]> {
    return this.http.get<ApiResult<ApiChannel>>(`${this.baseUrl}/`).pipe(
      map((apiResult) => apiResult.results.map(ChannelMapper.toDomain))
    );
  }

  /**
   * Crea un nuevo canal
   */
  createChannel(newChannel: NewChannel): Observable<Channel> {
    const apiChannel = ChannelMapper.toApi(newChannel as Partial<Channel>);

    return this.http.post<ApiChannel>(`${this.baseUrl}/`, apiChannel).pipe(
      map((data) => ChannelMapper.toDomain(data)),
      tap((channel) => {
        this.loadChannel(channel.id);
        this.channelsResource.reload();
      })
    );
  }

  /**
   * Actualiza un canal existente
   */
  updateChannel(channelData: UpdateChannel): Observable<Channel> {
    const apiChannel = ChannelMapper.toApi(channelData as Partial<Channel>);
    return this.http.put<ApiChannel>(`${this.baseUrl}/${channelData.id}/`, apiChannel).pipe(
      map((data) => ChannelMapper.toDomain(data)),
      tap((channel) => {
        this.loadChannel(channel.id);
        this.channelsResource.reload();
      })
    );
  }

  /**
   * Elimina un canal
   */
  deleteChannel(channelId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${channelId}/`).pipe(
      tap(() => {
        if (this.channelId() === channelId) {
          this.resetChannel();
        }
        this.channelsResource.reload();
      })
    );
  }

  /** Asigna o desvincula un flujo de un canal */
  assignFlow(channelId: string, flowId: number | null): Observable<ApiChannel> {
    return this.http.patch<ApiChannel>(`${this.baseUrl}/${channelId}/`, { flow: flowId }).pipe(
      tap(() => {
        this.channelsResource.reload();
        if (this.channelId() === channelId) {
          this.channelResource.reload();
        }
      })
    );
  }

  /** Obtiene el snippet JS instalable para un canal web */
  getWebSnippet(channelId: string): Observable<WebChannelSnippet> {
    return this.http
      .get<ApiWebChannelSnippet>(`${this.baseUrl}/${channelId}/web-snippet/`)
      .pipe(map((snippet) => ChannelMapper.snippetFromApi(snippet)));
  }

  /** Inicializa sesion de chat web publico (sin auth) usando embed key + visitor_id */
  initializeWebChatSession(
    payload: WebChatSessionInitRequest
  ): Observable<WebChatSessionInitResponse> {
    return this.http
      .post<ApiWebChatSessionInitResponse>(`${environment.apiUrl}/api/chat/channels/web`, {
        access_token: payload.accessToken,
        visitor_id: payload.visitorId,
      })
      .pipe(
        map((response) => ({
          threadId: response.thread_id,
          participantId: response.participant_id,
          token: response.token,
        }))
      );
  }

  /** Genera snippet base usando el contrato oficial /api/chat/channels/web */
  buildWebEmbedSnippet(accessToken: string): WebChannelSnippet {
    const normalizedApiUrl = environment.apiUrl.replace(/\/$/, '');
    const safeAccessToken = this.escapeSnippetValue(accessToken || 'CHANNEL_EMBED_KEY');
    const safeApiUrl = this.escapeSnippetValue(normalizedApiUrl);
    const widgetCdnUrl = 'https://cdn.placeholder.com/quantum-chatbubble.min.js';
    const safeWidgetCdnUrl = this.escapeSnippetValue(widgetCdnUrl);

    const snippet = `<script>
(function () {
  window.QuantumChatConfig = {
    accessToken: '${safeAccessToken}',
    apiBaseUrl: '${safeApiUrl}',
    initEndpoint: '/api/chat/channels/web',
  };

  if (document.getElementById('quantum-chatbubble-widget')) {
    return;
  }

  var script = document.createElement('script');
  script.id = 'quantum-chatbubble-widget';
  script.src = '${safeWidgetCdnUrl}';
  script.async = true;
  script.crossOrigin = 'anonymous';

  script.onerror = function () {
    console.error('[QuantumChat] No se pudo cargar el widget desde CDN.');
  };

  document.head.appendChild(script);
})();
</script>`;

    return {
      snippet,
    };
  }

  /** Regenera el snippet JS instalable para un canal web */
  regenerateWebSnippet(channelId: string): Observable<WebChannelSnippet> {
    return this.http
      .post<ApiWebChannelSnippet>(`${this.baseUrl}/${channelId}/web-snippet/regenerate/`, {})
      .pipe(map((snippet) => ChannelMapper.snippetFromApi(snippet)));
  }

  /** Inicia el flujo de WhatsApp Embedded Signup */
  startWhatsAppEmbeddedSignup(channelId?: string): Observable<WhatsAppEmbeddedSignupStart> {
    return this.http
      .post<{ authorization_url: string; state?: string }>(
        `${this.baseUrl}/whatsapp/embedded-signup/start/`,
        {
          channel_id: channelId,
        }
      )
      .pipe(
        map((response) => ({
          authorizationUrl: response.authorization_url,
          state: response.state,
        }))
      );
  }

  /** Completa el flujo de WhatsApp Embedded Signup */
  completeWhatsAppEmbeddedSignup(
    payload: WhatsAppEmbeddedSignupCompletePayload
  ): Observable<WhatsAppEmbeddedSignupResult> {
    return this.http
      .post<{
        status?: 'idle' | 'pending' | 'connected' | 'error';
        channel_id?: string;
        external_id?: string;
        business_account_id?: string;
        phone_number_id?: string;
      }>(`${this.baseUrl}/whatsapp/embedded-signup/complete/`, {
        code: payload.code,
        state: payload.state,
        channel_id: payload.channelId,
      })
      .pipe(
        map((response) => ({
          status: response.status ?? 'pending',
          channelId: response.channel_id,
          externalId: response.external_id,
          businessAccountId: response.business_account_id,
          phoneNumberId: response.phone_number_id,
        })),
        tap((result) => {
          this.channelsResource.reload();
          if (result.channelId) {
            this.loadChannel(result.channelId);
          }
        })
      );
  }

  refresh(): void {
    this.channelsResource.reload();
    if (this.channelId()) {
      this.channelResource.reload();
    }
  }

  // Alias methods for compatibility
  async getAll(): Promise<Channel[]> {
    return firstValueFrom(this.getChannels());
  }

  async getById(id: string): Promise<Channel> {
    this.channelId.set(id);
    return firstValueFrom(this.getChannelById(id));
  }

  async create(newChannel: NewChannel): Promise<Channel> {
    return firstValueFrom(this.createChannel(newChannel));
  }

  async update(channelData: UpdateChannel): Promise<Channel> {
    this.channelId.set(channelData.id);
    return firstValueFrom(this.updateChannel(channelData));
  }

  async delete(id: string): Promise<void> {
    await firstValueFrom(this.deleteChannel(id));
  }

  private escapeSnippetValue(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  }
}
