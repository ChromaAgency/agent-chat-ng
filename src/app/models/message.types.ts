/**
 * Message type definitions
 * Basado en agent-chat/src/services/message.d.ts
 */

export interface Message {
  id: string;
  text: string;
  userId: number;
  threadId?: number;
  time: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NewMessage {
  text: string;
  userId: number;
  threadId: number;
}
