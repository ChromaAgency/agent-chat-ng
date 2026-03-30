import {
  type ApiChannel,
  type ApiWebChannelSnippet,
  type Channel,
  type WebChannelSnippet,
} from '../../models/channel.types';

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
      webEmbedSnippet: apiChannel.web_embed_snippet ?? undefined,
      creator: apiChannel.creator ?? undefined,
      agent: apiChannel.agent ?? undefined,
      accessToken: apiChannel.access_token,
      flow: apiChannel.flow ?? null,
      webConfig: apiChannel.web_config
        ? {
            allowedDomains: apiChannel.web_config.allowed_domains ?? [],
          }
        : null,
      whatsappBusinessAccountId: apiChannel.whatsapp_business_account_id,
      whatsappPhoneNumberId: apiChannel.whatsapp_phone_number_id,
      whatsappStatus: apiChannel.whatsapp_status ?? 'idle',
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
    if (channel.creator !== undefined) apiChannel.creator = channel.creator;
    if (channel.agent !== undefined) apiChannel.agent = channel.agent;
    if (channel.accessToken !== undefined) apiChannel.access_token = channel.accessToken;
    if (channel.flow !== undefined) apiChannel.flow = channel.flow;
    if (channel.webConfig !== undefined) {
      apiChannel.web_config = channel.webConfig
        ? {
            allowed_domains: channel.webConfig.allowedDomains ?? [],
          }
        : null;
    }

    return apiChannel;
  }

  static snippetFromApi(apiSnippet: ApiWebChannelSnippet): WebChannelSnippet {
    return {
      snippet: apiSnippet.snippet ?? apiSnippet.javascript_snippet ?? apiSnippet.embed_code ?? '',
      scriptUrl: apiSnippet.script_url,
      channelKey: apiSnippet.channel_key,
      installationUrl: apiSnippet.installation_url,
    };
  }
}
