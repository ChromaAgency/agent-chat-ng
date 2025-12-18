/**
 * Thread types for QuantumCorp Agent Chat
 */

export interface Thread {
  id: string;
  title?: string;
  externalId?: string;
  channelId?: number;
  lastMessage?: string;
  messageCount?: number;
  unreadCount?: number;
  status?: 'active' | 'closed' | 'pending';
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiThread {
  id: string;
  title?: string;
  external_id?: string;
  channel_id?: number;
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
}

export interface ApiResult<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
