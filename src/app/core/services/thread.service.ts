import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { httpResource } from '@angular/common/http';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ThreadMapper } from '../mappers/thread.mapper';
import {
  type ApiResult,
  type ApiThread,
  type NewThread,
  type Thread,
} from '../../models/thread.types';

/**
 * ThreadService - Operaciones de threads dentro de un canal
 */
@Injectable({
  providedIn: 'root',
})
export class ThreadService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/chat/channels`;

  private readonly channelId = signal<string | null>(null);
  private readonly threadId = signal<string | null>(null);

  readonly threadsResource = httpResource<ApiResult<ApiThread>>(() => {
    const currentChannelId = this.channelId();
    if (!currentChannelId) return undefined;

    return {
      url: this.getThreadsUrl(currentChannelId),
    };
  });

  readonly threads = computed<Thread[]>(() => {
    const apiThreadsRes = this.threadsResource.value();
    const apiThreads = apiThreadsRes?.results;
    if (!apiThreads) return [];
    return apiThreads.map(ThreadMapper.toDomain);
  });

  readonly threadResource = httpResource<ApiThread>(() => {
    const currentChannelId = this.channelId();
    const currentThreadId = this.threadId();
    if (!currentChannelId || !currentThreadId) return undefined;

    return {
      url: this.getThreadUrl(currentChannelId, currentThreadId),
    };
  });

  readonly thread = computed<Thread | null>(() => {
    const apiThread = this.threadResource.value();
    if (!apiThread) return null;
    return ThreadMapper.toDomain(apiThread);
  });

  loadChannel(channelId: string): void {
    this.channelId.set(channelId);
    this.threadsResource.reload();
  }

  loadThread(channelId: string, threadId: string): void {
    this.channelId.set(channelId);
    this.threadId.set(threadId);
    this.threadResource.reload();
  }

  resetThread(): void {
    this.threadId.set(null);
    this.threadResource.reload();
  }

  resetChannel(): void {
    this.channelId.set(null);
    this.threadId.set(null);
    this.threadsResource.reload();
    this.threadResource.reload();
  }

  getThread(channelId: string, threadId: string): Observable<Thread> {
    return this.http.get<ApiThread>(this.getThreadUrl(channelId, threadId)).pipe(
      map((apiThread) => ThreadMapper.toDomain(apiThread))
    );
  }

  getThreads(channelId: string): Observable<Thread[]> {
    this.channelId.set(channelId);

    return this.http.get<ApiResult<ApiThread>>(this.getThreadsUrl(channelId)).pipe(
      map((apiResult) => apiResult.results.map(ThreadMapper.toDomain)),
      tap(() => this.threadsResource.reload())
    );
  }

  createThread(channelId: string, newThread: NewThread): Observable<Thread> {
    const apiThread = ThreadMapper.toApi(newThread as Thread);

    return this.http.post<ApiThread>(this.getThreadsUrl(channelId), apiThread).pipe(
      map((data) => ThreadMapper.toDomain(data)),
      tap((createdThread) => {
        this.loadThread(channelId, createdThread.id);
        this.threadsResource.reload();
      })
    );
  }

  updateThread(channelId: string, threadId: string, thread: Partial<Thread>): Observable<Thread> {
    const apiThread = ThreadMapper.toApi(thread);

    return this.http.put<ApiThread>(this.getThreadUrl(channelId, threadId), apiThread).pipe(
      map((data) => ThreadMapper.toDomain(data)),
      tap((updatedThread) => {
        this.loadThread(channelId, updatedThread.id);
        this.threadResource.reload();
        this.threadsResource.reload();
      })
    );
  }

  deleteThread(channelId: string, threadId: string): Observable<void> {
    return this.http.delete<void>(this.getThreadUrl(channelId, threadId)).pipe(
      tap(() => {
        this.resetThread();
        this.threadsResource.reload();
      })
    );
  }

  private getThreadsUrl(channelId: string): string {
    return `${this.baseUrl}/${channelId}/threads/`;
  }

  private getThreadUrl(channelId: string, threadId: string): string {
    return `${this.getThreadsUrl(channelId)}${threadId}/`;
  }
}
