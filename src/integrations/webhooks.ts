import { Client, Guild, Webhook, TextChannel, EmbedBuilder } from 'discord.js';
import type { Integration } from './loader';

export class Webhooks implements Integration {
  name = 'webhooks';
  capabilities = [
    'webhook-create', 'webhook-delete', 'webhook-list', 'webhook-send',
    'webhook-edit', 'webhook-incoming',
  ];

  init(_client: Client) {}

  static async createWebhook(guild: Guild, channelId: string, opts: {
    name: string; avatar?: string; reason?: string;
  }) {
    const ch = guild.channels.cache.get(channelId);
    if (!ch || !('createWebhook' in ch)) throw new Error('Channel not found or cannot have webhooks');
    const wh = await (ch as TextChannel).createWebhook({
      name: opts.name, avatar: opts.avatar, reason: opts.reason,
    });
    return { id: wh.id, token: wh.token, url: wh.url, name: wh.name };
  }

  static async listWebhooks(guild: Guild, channelId?: string) {
    let webhooks;
    if (channelId) {
      const ch = guild.channels.cache.get(channelId);
      if (!ch || !('fetchWebhooks' in ch)) throw new Error('Channel not found');
      webhooks = await (ch as TextChannel).fetchWebhooks();
    } else {
      webhooks = await guild.fetchWebhooks();
    }
    return webhooks.map(w => ({
      id: w.id, name: w.name, channelId: w.channelId,
      url: w.url, creator: w.owner && 'tag' in w.owner ? w.owner.tag : w.owner?.username,
    }));
  }

  static async deleteWebhook(guild: Guild, webhookId: string, reason?: string) {
    const webhooks = await guild.fetchWebhooks();
    const wh = webhooks.get(webhookId);
    if (!wh) throw new Error('Webhook not found');
    await wh.delete(reason);
    return { deleted: webhookId };
  }

  static async sendViaWebhook(webhookUrl: string, opts: {
    content?: string; username?: string; avatarURL?: string;
    embeds?: Array<{ title?: string; description?: string; color?: number }>;
  }) {
    const body: any = {};
    if (opts.content) body.content = opts.content;
    if (opts.username) body.username = opts.username;
    if (opts.avatarURL) body.avatar_url = opts.avatarURL;
    if (opts.embeds) body.embeds = opts.embeds;

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Webhook send failed: ${res.status}`);
    return { sent: true };
  }
}
