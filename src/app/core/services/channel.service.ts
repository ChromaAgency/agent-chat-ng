import { Injectable, resource, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ChannelMapper } from '../mappers/channel.mapper';
import {
  type ApiChannel,
  type ApiResult,
  type Channel,
  type NewChannel,
  type UpdateChannel,
} from '../../models/channel.types';

/**
 * ChannelService - CRUD operations using httpResource
 * Follows the same pattern as AgentService
 */
@Injectable({
  providedIn: 'root',
})
export class ChannelService {
  private baseUrl = `${environment.apiUrl}/channels/`;

  // Trigger signals for resource refresh
  private refreshTrigger = signal(0);
  private channelIdRequest = signal<string | undefined>(undefined);

  /**
   * Resource for fetching all channels
   */
  channelsResource = resource({
    loader: async ({ abortSignal }) => {
      this.refreshTrigger(); // Subscribe to trigger

      const response = await fetch(this.baseUrl, {
        signal: abortSignal,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch channels: ${response.statusText}`);
      }

      const data: ApiResult<ApiChannel> = await response.json();
      return data.results.map(ChannelMapper.toDomain);
    },
  });

  /**
   * Resource for fetching a single channel by ID
   */
  channelResource = resource({
    loader: async ({ abortSignal }) => {
      const id = this.channelIdRequest();
      if (!id) return null;

      const response = await fetch(`${this.baseUrl}${id}/`, {
        signal: abortSignal,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch channel: ${response.statusText}`);
      }

      const data: ApiChannel = await response.json();
      return ChannelMapper.toDomain(data);
    },
  });

  /**
   * Load a specific channel by ID
   */
  loadChannel(id: string) {
    this.channelIdRequest.set(id);
  }

  /**
   * Refresh channels list
   */
  refresh() {
    this.refreshTrigger.update((v) => v + 1);
  }

  /**
   * Create a new channel
   */
  async createChannel(newChannel: NewChannel): Promise<Channel> {
    const apiChannel = ChannelMapper.toApi(newChannel as Channel);

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(apiChannel),
    });

    if (!response.ok) {
      throw new Error(`Failed to create channel: ${response.statusText}`);
    }

    const data: ApiChannel = await response.json();
    this.refresh();
    return ChannelMapper.toDomain(data);
  }

  /**
   * Update an existing channel
   */
  async updateChannel(channelData: UpdateChannel): Promise<Channel> {
    const apiChannel = ChannelMapper.toApi(channelData as Channel);

    const response = await fetch(`${this.baseUrl}${channelData.id}/`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(apiChannel),
    });

    if (!response.ok) {
      throw new Error(`Failed to update channel: ${response.statusText}`);
    }

    const data: ApiChannel = await response.json();
    this.refresh();
    return ChannelMapper.toDomain(data);
  }

  /**
   * Delete a channel
   */
  async deleteChannel(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${id}/`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete channel: ${response.statusText}`);
    }

    this.refresh();
  }

  // Alias methods for compatibility with new components
  async getAll(): Promise<Channel[]> {
    const response = await fetch(this.baseUrl, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch channels: ${response.statusText}`);
    }

    const data: ApiResult<ApiChannel> = await response.json();
    return data.results.map(ChannelMapper.toDomain);
  }

  async getById(id: string): Promise<Channel> {
    const response = await fetch(`${this.baseUrl}${id}/`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch channel: ${response.statusText}`);
    }

    const data: ApiChannel = await response.json();
    return ChannelMapper.toDomain(data);
  }

  async create(newChannel: NewChannel): Promise<Channel> {
    return this.createChannel(newChannel);
  }

  async update(channelData: UpdateChannel): Promise<Channel> {
    return this.updateChannel(channelData);
  }

  async delete(id: string): Promise<void> {
    return this.deleteChannel(id);
  }
}
