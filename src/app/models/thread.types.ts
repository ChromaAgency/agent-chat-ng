/**
 * Thread types for QuantumCorp Agent Chat
 */

import { type ApiMessage, type MessageType } from './message.types';

export interface Thread {
  id: string;
  title?: string;
  externalId?: string;
  creator: number;
  channel: number;
  threadFeeling: number;
  lastMessage?: string;
  messageCount?: number;
  unreadCount?: number;
  status?: 'active' | 'closed' | 'pending';
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiThread {
  id: number;
  title?: string;
  external_id?: string;
  creator: number;
  channel: number;
  thread_feeling: number;
  last_message?: string;
  message_count?: number;
  unread_count?: number;
  status?: 'active' | 'closed' | 'pending';
  created_at: string;
  updated_at: string;
}

export interface NewThread {
  title?: string;
  externalId?: string;
  creator: number;
  channel: number;
  threadFeeling?: number;
}

export interface ApiResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type WsStatusEvent = {
  type: 'status';
  status: 'connected' | 'disconnected' | 'error';
  message?: string;
};

export type WsNewMessageEvent = {
  type: 'new_message';
  thread_id: number;
  message_id: number;
  message?: ApiMessage;
};

export type WsMessageUpdatedEvent = {
  type: 'message_updated';
  thread_id: number;
  message_id: number;
  message?: ApiMessage;
};

export type WsTypingIndicatorEvent = {
  type: 'typing_indicator';
  thread_id: number;
  user_id: number;
  is_typing: boolean;
};

export type WsJoinedThreadEvent = {
  type: 'joined_thread';
  thread_id: number;
  user_id: number;
};

export type WsLeftThreadEvent = {
  type: 'left_thread';
  thread_id: number;
  user_id: number;
};

export type WsEvent =
  | WsStatusEvent
  | WsNewMessageEvent
  | WsMessageUpdatedEvent
  | WsTypingIndicatorEvent
  | WsJoinedThreadEvent
  | WsLeftThreadEvent;

export type WsSendMessageCommand = {
  type: 'send_message';
  thread_id: number;
  content: string;
  sender: number;
  message_type?: MessageType;
  reply_to?: number | null;
};

export type WsEditMessageCommand = {
  type: 'edit_message';
  thread_id: number;
  message_id: number;
  content: string;
};

export type WsTypingCommand = {
  type: 'typing';
  thread_id: number;
  user_id: number;
  is_typing: boolean;
};

export type WsJoinThreadCommand = {
  type: 'join_thread';
  thread_id: number;
  user_id?: number;
};

export type WsLeaveThreadCommand = {
  type: 'leave_thread';
  thread_id: number;
  user_id?: number;
};

export type WsCommand =
  | WsSendMessageCommand
  | WsEditMessageCommand
  | WsTypingCommand
  | WsJoinThreadCommand
  | WsLeaveThreadCommand;
