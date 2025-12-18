import { Injectable, resource, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { Message, NewMessage } from '../../models/message.types';

/**
 * MessageService - CRUD operations for messages
 * Basado en agent-chat/src/services/messageService.ts
 */
@Injectable({
  providedIn: 'root',
})
export class MessageService {
  private baseUrl = `${environment.apiUrl}/messages/`;

  // Trigger signals for resource refresh
  private refreshTrigger = signal(0);

  /**
   * Get messages by thread ID
   */
  async getByThreadId(threadId: number): Promise<Message[]> {
    const response = await fetch(`${this.baseUrl}?thread_id=${threadId}`, {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch messages: ${response.statusText}`);
    }

    const data = await response.json();
    return data.results || data || [];
  }

  /**
   * Create a new message
   */
  async create(newMessage: NewMessage): Promise<Message> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(newMessage),
    });

    if (!response.ok) {
      throw new Error(`Failed to create message: ${response.statusText}`);
    }

    const data: Message = await response.json();
    return data;
  }

  /**
   * Delete a message
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}${id}/`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to delete message: ${response.statusText}`);
    }
  }
}
