import { type ApiMessage, type Message } from '../../models/message.types';

/**
 * Message mapper - Convert between API and domain models
 */
export class MessageMapper {
  static toDomain(apiMessage: ApiMessage): Message {
    return {
      id: String(apiMessage.id),
      thread: apiMessage.thread,
      content: apiMessage.content,
      sender: apiMessage.sender,
      user: apiMessage.user,
      replyTo: apiMessage.reply_to,
      createdAt: apiMessage.created_at,
      updatedAt: apiMessage.updated_at,
      messageType: apiMessage.message_type,
      detectedLanguage: apiMessage.detected_language,
      messageFeeling: apiMessage.message_feeling,
    };
  }
}
