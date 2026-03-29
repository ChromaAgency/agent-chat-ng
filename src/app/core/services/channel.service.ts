import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ChannelMapper } from '../mappers/channel.mapper';
import {
  type ApiChannel,
  type ApiResult,
  type Channel,
  type NewChannel,
  type UpdateChannel,
} from '../../models/channel.types';
import { map, Observable } from 'rxjs';

/**
 * ChannelService - CRUD operations using httpResource
 * Follows the same pattern as AgentService
 */
@Injectable({
  providedIn: 'root',
})
export class ChannelService {
  http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/channels`;

  /**
   * Signal que controla el channelId para obtener un canal específico
   */
  private readonly channelId = signal<string | null>(null);

  /**
   * Resource para obtener todos los canales
   */
  readonly channelsResource = httpResource<ApiResult<ApiChannel>>(() => ({
    url: this.baseUrl,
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
  readonly channelResource = httpResource<ApiChannel>(() => ({
    url: `${this.baseUrl}/${this.channelId()}`,
  }));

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
    return this.http.get<ApiChannel>(`${this.baseUrl}/${this.channelId()}`).pipe(
      map((apiChannel) => ChannelMapper.toDomain(apiChannel))
    );
  }

  getChannels(): Observable<Channel[]> {
    return this.http.get<ApiResult<ApiChannel>>(`${this.baseUrl}/`).pipe(
      map((apiResult) => apiResult.results.map(ChannelMapper.toDomain))
    );
  }

  /**
   * Crea un nuevo canal
   */
  async createChannel(newChannel: NewChannel) {
    const apiChannel = ChannelMapper.toApi(newChannel as Channel);

    const response = await this.http.post<ApiChannel>(`${this.baseUrl}/`, apiChannel);
    response.subscribe({
      next: (data) => {
        const channel = ChannelMapper.toDomain(data);
        this.loadChannel(channel.id);
      },
      error: (err) => {
        throw new Error('Error al crear canal, contacte un administrador');
      },
      complete: () => {
        this.channelsResource.reload();
      }
    });
    return response;
  }

  /**
   * Actualiza un canal existente
   */
  async updateChannel(channelData: UpdateChannel): Promise<Observable<ApiChannel>> {
    const apiChannel = ChannelMapper.toApi(channelData as Channel);
    const response = await this.http.put<ApiChannel>(`${this.baseUrl}/${this.channelId()}/`, apiChannel);
    response.subscribe({
      next: (data) => {
        const updatedChannel = ChannelMapper.toDomain(data as ApiChannel);
        this.loadChannel(updatedChannel.id);
      },
      error: (err) => {
        throw new Error('Error al actualizar canal, contacte un administrador');
      },
      complete: () => {
        this.channelResource.reload();
        this.channelsResource.reload();
      }
    });
    return response;
  }

  /**
   * Elimina un canal
   */
  async deleteChannel(channelId: string): Promise<Observable<any>> {
    const response = await this.http.delete(`${this.baseUrl}/${channelId}/`);
    response.subscribe({
      next: () => {
        this.resetChannel();
      },
      error: (err) => {
        throw new Error('Error al eliminar canal, contacte un administrador');
      },
      complete: () => {
        this.channelsResource.reload();
      }
    });
    return response;
  }

  /** Asigna o desvincula un flujo de un canal */
  assignFlow(channelId: string, flowId: number | null): Observable<ApiChannel> {
    return this.http.patch<ApiChannel>(`${this.baseUrl}/${channelId}/`, { flow: flowId });
  }

  refresh(): void {
    this.channelsResource.reload();
    this.channelResource.reload();
  }

  // Alias methods for compatibility
  async getAll(): Promise<Channel[]> {
    return new Promise((resolve, reject) => {
      this.getChannels().subscribe({
        next: (channels) => resolve(channels),
        error: (err) => reject(err)
      });
    });
  }

  async getById(id: string): Promise<Channel> {
    this.channelId.set(id);
    return new Promise((resolve, reject) => {
      this.getChannel().subscribe({
        next: (channel) => resolve(channel),
        error: (err) => reject(err)
      });
    });
  }

  async create(newChannel: NewChannel): Promise<Channel> {
    return new Promise((resolve, reject) => {
      this.createChannel(newChannel).then(obs => {
        obs.subscribe({
          next: (data) => resolve(ChannelMapper.toDomain(data)),
          error: (err) => reject(err)
        });
      });
    });
  }

  async update(channelData: UpdateChannel): Promise<Channel> {
    this.channelId.set(channelData.id);
    return new Promise((resolve, reject) => {
      this.updateChannel(channelData).then(obs => {
        obs.subscribe({
          next: (data) => resolve(ChannelMapper.toDomain(data)),
          error: (err) => reject(err)
        });
      });
    });
  }

  async delete(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.deleteChannel(id).then(obs => {
        obs.subscribe({
          next: () => resolve(),
          error: (err) => reject(err)
        });
      });
    });
  }
}
