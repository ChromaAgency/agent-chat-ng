import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ThreadMapper } from '../mappers/thread.mapper';
import {
  type ApiThread,
  type ApiResult,
  type Thread,
  type NewThread,
} from '../../models/thread.types';
import { map, Observable } from 'rxjs';
import { httpResource } from '@angular/common/http';

/**
 * ThreadService - CRUD operations using httpResource and HttpClient
 * Follows the same pattern as AgentService
 */
@Injectable({
  providedIn: 'root',
})
export class ThreadService {
  http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/threads/`;

  /**
   * Signal que controla el threadId para obtener un thread específico
   */
  private readonly threadId = signal<string | null>(null);

  /**
   * Resource for fetching all threads
   */
  readonly threadsResource = httpResource<ApiResult<ApiThread>>(() => ({
    url: this.baseUrl,
  }));

  readonly threads = computed<Thread[]>(() => {
    const apiThreadsRes = this.threadsResource.value();
    const apiThreads = apiThreadsRes?.results;
    if (!apiThreads) return [];
    return apiThreads.map(ThreadMapper.toDomain) || [];
  });

  /**
   * Resource for fetching a single thread by ID
   */
  readonly threadResource = httpResource<ApiThread>(() => ({
    url: `${this.baseUrl}${this.threadId()}/`,
  }));

  readonly thread = computed<Thread | null>(() => {
    const apiThread = this.threadResource.value();
    if (!apiThread) return null;
    return ThreadMapper.toDomain(apiThread);
  });

  /**
   * Load a specific thread by ID
   */
  loadThread(id: string): void {
    this.threadId.set(id);
    this.threadResource.reload();
  }

  resetThread(): void {
    this.threadId.set(null);
    this.threadResource.reload();
  }

  getThread(): Observable<Thread> {
    return this.http.get<ApiThread>(`${this.baseUrl}${this.threadId()}/`).pipe(
      map((apiThread) => ThreadMapper.toDomain(apiThread))
    );
  }

  getThreads(): Observable<Thread[]> {
    const response = this.http.get<ApiResult<ApiThread>>(`${this.baseUrl}`).pipe(
      map((apiResult) => apiResult.results.map(ThreadMapper.toDomain))
    );
    response.subscribe({
      next: () => {
        this.threadsResource.reload();
      },
      error: (err) => {
        throw new Error('Error al obtener threads, contacte un administrador');
      }
    });
    return response;
  }

  /**
   * Create a new thread
   */
  async createThread(newThread: NewThread) {
    const apiThread = ThreadMapper.toApi(newThread as Thread);

    const response = await this.http.post<ApiThread>(`${this.baseUrl}`, apiThread);
    response.subscribe({
      next: (data) => {
        const createdThread = ThreadMapper.toDomain(data);
        this.loadThread(createdThread.id);
      },
      error: (err) => {
        throw new Error('Error al crear thread, contacte un administrador');
      },
      complete: () => {
        this.threadsResource.reload();
      }
    });
    return response;
  }

  /**
   * Update a thread
   */
  async updateThread(thread: Thread): Promise<Observable<ApiThread>> {
    const apiThread = ThreadMapper.toApi(thread);
    const response = await this.http.put<ApiThread>(`${this.baseUrl}${this.threadId()}/`, apiThread);
    response.subscribe({
      next: (data) => {
        const updatedThread = ThreadMapper.toDomain(data);
        this.loadThread(updatedThread.id);
      },
      error: (err) => {
        throw new Error('Error al actualizar thread, contacte un administrador');
      },
      complete: () => {
        this.threadResource.reload();
        this.threadsResource.reload();
      }
    });
    return response;
  }

  /**
   * Delete a thread
   */
  async deleteThread(id: string): Promise<Observable<any>> {
    const response = await this.http.delete(`${this.baseUrl}${id}/`);
    response.subscribe({
      next: () => {
        this.resetThread();
      },
      error: (err) => {
        throw new Error('Error al eliminar thread, contacte un administrador');
      },
      complete: () => {
        this.threadsResource.reload();
      }
    });
    return response;
  }
}
