import { type ApiThread, type Thread } from '../../models/thread.types';

/**
 * Thread mapper - Convert between API and domain models
 */
export class ThreadMapper {
  static toDomain(apiThread: ApiThread): Thread {
    return {
      id: String(apiThread.id),
      title: apiThread.title,
      externalId: apiThread.external_id,
      creator: apiThread.creator,
      channel: apiThread.channel,
      threadFeeling: apiThread.thread_feeling,
      lastMessage: apiThread.last_message,
      messageCount: apiThread.message_count,
      unreadCount: apiThread.unread_count,
      status: apiThread.status,
      createdAt: new Date(apiThread.created_at),
      updatedAt: new Date(apiThread.updated_at),
    };
  }

  static toApi(thread: Partial<Thread>): Partial<ApiThread> {
    const apiThread: Partial<ApiThread> = {};

    if (thread.title !== undefined) apiThread.title = thread.title;
    if (thread.externalId !== undefined) apiThread.external_id = thread.externalId;
    if (thread.creator !== undefined) apiThread.creator = thread.creator;
    if (thread.channel !== undefined) apiThread.channel = thread.channel;
    if (thread.threadFeeling !== undefined) apiThread.thread_feeling = thread.threadFeeling;

    return apiThread;
  }
}
