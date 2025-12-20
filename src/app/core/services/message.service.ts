import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import type { Message, NewMessage } from '../../models/message.types';
import { map, Observable } from 'rxjs';

/**
 * MessageService - CRUD operations for messages
 * Basado en agent-chat/src/services/messageService.ts
 */
@Injectable({
  providedIn: 'root',
})
export class MessageService {
  http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/messages/`;

  /**
   * Get messages by thread ID
   */
  getByThreadId(threadId: number): Observable<Message[]> {
    return this.http.get<{ results: Message[] }>(`${this.baseUrl}?thread_id=${threadId}`).pipe(
      map((data) => data.results || [])
    );
  }

  /**
   * Create a new message
   */
  create(newMessage: NewMessage): Observable<Message> {
    return this.http.post<Message>(this.baseUrl, newMessage);
  }

  /**
   * Delete a message
   */
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${id}/`);
  }
}
