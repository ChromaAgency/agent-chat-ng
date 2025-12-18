import { type ApiThread, type Thread } from '../../models/thread.types';

/**
 * Thread mapper - Convert between API and domain models
 */
export class ThreadMapper {
  static toDomain(apiThread: ApiThread): Thread {
    return {
      id: apiThread.id,
      title: apiThread.title,
      externalId: apiThread.external_id,
      createdAt: new Date(apiThread.created_at),
      updatedAt: new Date(apiThread.updated_at),
    };
  }

  static toApi(thread: Partial<Thread>): Partial<ApiThread> {
    const apiThread: Partial<ApiThread> = {};

    if (thread.title !== undefined) apiThread.title = thread.title;
    if (thread.externalId !== undefined) apiThread.external_id = thread.externalId;

    return apiThread;
  }
}
