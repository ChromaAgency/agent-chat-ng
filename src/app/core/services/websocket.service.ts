import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { EMPTY, Observable, filter } from 'rxjs';
import { webSocket, WebSocketSubject } from 'rxjs/webSocket';
import { environment } from '../../../environments/environment';
import type { WsCommand, WsEvent } from '../../models/thread.types';

/**
 * WebSocketService - Maneja la conexión en tiempo real por thread
 */
@Injectable({
  providedIn: 'root',
})
export class WebSocketService {
  private readonly platformId = inject(PLATFORM_ID);
  private wsSubject: WebSocketSubject<WsEvent | WsCommand> | null = null;

  connect(threadId: string, token?: string): Observable<WsEvent> {
    if (!isPlatformBrowser(this.platformId)) {
      return EMPTY;
    }

    this.disconnect();

    this.wsSubject = webSocket<WsEvent | WsCommand>({
      url: this.getThreadWsUrl(threadId, token),
      deserializer: ({ data }) => JSON.parse(data) as WsEvent,
      serializer: (value) => JSON.stringify(value),
    });

    return this.wsSubject.pipe(filter((event): event is WsEvent => this.isWsEvent(event)));
  }

  disconnect(): void {
    this.wsSubject?.complete();
    this.wsSubject = null;
  }

  send(command: WsCommand): void {
    this.wsSubject?.next(command);
  }

  private getThreadWsUrl(threadId: string, token?: string): string {
    const normalizedApiUrl = environment.apiUrl.replace(/\/$/, '');
    const wsBaseUrl = normalizedApiUrl
      .replace(/^https:\/\//, 'wss://')
      .replace(/^http:\/\//, 'ws://');

    if (token) {
      return `${wsBaseUrl}/ws/chat/${threadId}/?token=${encodeURIComponent(token)}`;
    }

    return `${wsBaseUrl}/ws/chat/${threadId}/`;
  }

  private isWsEvent(value: WsEvent | WsCommand): value is WsEvent {
    return [
      'status',
      'new_message',
      'message_updated',
      'typing_indicator',
      'joined_thread',
      'left_thread',
    ].includes(value.type);
  }
}
