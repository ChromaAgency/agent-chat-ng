import { type ApiChannel, type Channel } from '../../models/channel.types';

/**
 * Channel mapper - Convert between API and domain models
 */
export class ChannelMapper {
  static toDomain(apiChannel: ApiChannel): Channel {
    return {
      id: apiChannel.id,
      url: apiChannel.url,
      name: apiChannel.name,
      channelType: apiChannel.channel_type,
      channelIntegration: apiChannel.channel_integration,
      externalId: apiChannel.external_id,
      description: apiChannel.description,
      createdAt: new Date(apiChannel.created_at),
      agent: apiChannel.agent,
      accessToken: apiChannel.access_token,
      flow: apiChannel.flow ?? null,
    };
  }

  static toApi(channel: Partial<Channel>): Partial<ApiChannel> {
    const apiChannel: Partial<ApiChannel> = {};

    if (channel.name !== undefined) apiChannel.name = channel.name;
    if (channel.channelType !== undefined) apiChannel.channel_type = channel.channelType;
    if (channel.channelIntegration !== undefined)
      apiChannel.channel_integration = channel.channelIntegration;
    if (channel.externalId !== undefined) apiChannel.external_id = channel.externalId;
    if (channel.description !== undefined) apiChannel.description = channel.description;
    if (channel.agent !== undefined) apiChannel.agent = channel.agent;
    if (channel.accessToken !== undefined) apiChannel.access_token = channel.accessToken;

    return apiChannel;
  }
}
