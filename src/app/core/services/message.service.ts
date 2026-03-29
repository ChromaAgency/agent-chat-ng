import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { map, Observable } from 'rxjs';
import { MessageMapper } from '../mappers/message.mapper';
import type { ApiResult } from '../../models/thread.types';
import type { ApiMessage, Message, NewMessage } from '../../models/message.types';

/**
 * MessageService - Operaciones para mensajes en un thread dentro de un canal
 */
@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/chat/channels`;

  private getMessagesUrl(channelId: string, threadId: string): string {
    return `${this.baseUrl}/${channelId}/threads/${threadId}/messages/`;
  }

  private getMessageUrl(channelId: string, threadId: string, messageId: string): string {
    return `${this.getMessagesUrl(channelId, threadId)}${messageId}/`;
  }

  getByThread(channelId: string, threadId: string): Observable<Message[]> {
    return this.http
      .get<ApiResult<ApiMessage> | ApiMessage[]>(this.getMessagesUrl(channelId, threadId))
      .pipe(
        map((response) => {
          const results = Array.isArray(response) ? response : response.results;
          return results.map((item) => MessageMapper.toDomain(item));
        })
      );
  }

  getById(channelId: string, threadId: string, messageId: string): Observable<Message> {
    return this.http
      .get<ApiMessage>(this.getMessageUrl(channelId, threadId, messageId))
      .pipe(map((apiMessage) => MessageMapper.toDomain(apiMessage)));
  }

  create(channelId: string, threadId: string, newMessage: NewMessage): Observable<Message> {
    return this.http
      .post<ApiMessage>(this.getMessagesUrl(channelId, threadId), newMessage)
      .pipe(map((apiMessage) => MessageMapper.toDomain(apiMessage)));
  }

  delete(channelId: string, threadId: string, messageId: string): Observable<void> {
    return this.http.delete<void>(this.getMessageUrl(channelId, threadId, messageId));
  }
}
