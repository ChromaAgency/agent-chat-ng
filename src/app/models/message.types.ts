/**
 * Message type definitions
 * Basado en agent-chat/src/services/message.d.ts
 */

export type MessageType = 'text' | 'image' | 'audio' | 'video' | 'document';

export interface Message {
  id: string;
  thread: number;
  content: string;
  sender: number;
  user: number | null;
  replyTo: number | null;
  createdAt: string;
  updatedAt: string;
  messageType: MessageType;
  detectedLanguage: string;
  messageFeeling: number;
}

export interface ApiMessage {
  id: number;
  thread: number;
  content: string;
  sender: number;
  user: number | null;
  reply_to: number | null;
  created_at: string;
  updated_at: string;
  message_type: MessageType;
  detected_language: string;
  message_feeling: number;
}

export interface NewMessage {
  content: string;
  sender: number;
}
