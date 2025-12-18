import { Injectable, resource, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ThreadMapper } from '../mappers/thread.mapper';
import {
  type ApiThread,
  type ApiResult,
  type Thread,
  type NewThread,
} from '../../models/thread.types';

/**
 * ThreadService - CRUD operations using httpResource
 * Follows the same pattern as AgentService
 */
@Injectable({
  providedIn: 'root',
})
export class ThreadService {
  private baseUrl = `${environment.apiUrl}/threads/`;

  // Trigger signals for resource refresh
  private refreshTrigger = signal(0);
  private threadIdRequest = signal<string | undefined>(undefined);

  /**
   * Resource for fetching all threads
   */
  threadsResource = resource({
    loader: async ({ abortSignal }) => {
      this.refreshTrigger(); // Subscribe to trigger

      const response = await fetch(this.baseUrl, {
        signal: abortSignal,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch threads: ${response.statusText}`);
      }

      const data: ApiResult<ApiThread> = await response.json();
      return data.results.map(ThreadMapper.toDomain);
    },
  });

  /**
   * Resource for fetching a single thread by ID
   */
  threadResource = resource({
    loader: async ({ abortSignal }) => {
      const id = this.threadIdRequest();
      if (!id) return null;

      const response = await fetch(`${this.baseUrl}${id}/`, {
        signal: abortSignal,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch thread: ${response.statusText}`);
      }

      const data: ApiThread = await response.json();
      return ThreadMapper.toDomain(data);
    },
  });

  /**
   * Load a specific thread by ID
   */
  loadThread(id: string) {
    this.threadIdRequest.set(id);
  }

  /**
   * Refresh threads list
   */
  refresh() {
    this.refreshTrigger.update((v) => v + 1);
  }

  /**
   * Create a new thread
   */
  async createThread(newThread: NewThread): Promise<Thread> {
    const apiThread = ThreadMapper.toApi(newThread as Thread);

    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(apiThread),
    });

    if (!response.ok) {
      throw new Error(`Failed to create thread: ${response.statusText}`);
    }

    const data: ApiThread = await response.json();
    this.refresh();
    return ThreadMapper.toDomain(data);
  }

  /**
   * Delete a thread
   */
  async deleteThread(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${id}/`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete thread: ${response.statusText}`);
    }

    this.refresh();
  }

  // Alias methods for compatibility with new components
  async getAll(): Promise<Thread[]> {
    const response = await fetch(this.baseUrl, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch threads: ${response.statusText}`);
    }

    const data: ApiResult<ApiThread> = await response.json();
    return data.results.map(ThreadMapper.toDomain);
  }

  async getById(id: string): Promise<Thread> {
    const response = await fetch(`${this.baseUrl}${id}/`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch thread: ${response.statusText}`);
    }

    const data: ApiThread = await response.json();
    return ThreadMapper.toDomain(data);
  }
}
