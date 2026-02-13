import {
  Client, Guild, GuildMember, AutoModerationRuleTriggerType,
  AutoModerationActionType, AutoModerationRuleEventType,
} from 'discord.js';
import type { Integration } from './loader';

export interface FilterRule {
  id: string;
  words: string[];
  action: 'delete' | 'timeout' | 'alert';
  alertChannelId?: string;
}

export class Moderation implements Integration {
  name = 'moderation';
  capabilities = [
    'ban', 'kick', 'timeout', 'unban',
    'automod-create', 'automod-delete', 'automod-list',
    'message-purge', 'message-filter',
  ];

  private filters: FilterRule[] = [];

  init(client: Client) {
    // Listen for messages to apply custom filters
    client.on('messageCreate', async (msg) => {
      if (msg.author.bot || !msg.guild) return;
      for (const rule of this.filters) {
        const content = msg.content.toLowerCase();
        if (rule.words.some(w => content.includes(w.toLowerCase()))) {
          if (rule.action === 'delete') {
            await msg.delete().catch(() => {});
          } else if (rule.action === 'timeout') {
            await msg.member?.timeout(5 * 60_000, 'Auto-filter').catch(() => {});
            await msg.delete().catch(() => {});
          } else if (rule.action === 'alert' && rule.alertChannelId) {
            const ch = msg.guild.channels.cache.get(rule.alertChannelId);
            if (ch && 'send' in ch) {
              await (ch as any).send(`⚠️ Filter triggered by ${msg.author.tag} in <#${msg.channel.id}>: ||${msg.content.slice(0, 200)}||`);
            }
          }
          break;
        }
      }
    });
  }

  // ── Ban / Kick / Timeout ──

  static async ban(guild: Guild, userId: string, opts?: { reason?: string; deleteMessageDays?: number }) {
    await guild.members.ban(userId, {
      reason: opts?.reason,
      deleteMessageSeconds: (opts?.deleteMessageDays ?? 0) * 86400,
    });
    return { userId, action: 'banned' };
  }

  static async unban(guild: Guild, userId: string, reason?: string) {
    await guild.members.unban(userId, reason);
    return { userId, action: 'unbanned' };
  }

  static async kick(guild: Guild, userId: string, reason?: string) {
    const member = await guild.members.fetch(userId);
    await member.kick(reason);
    return { userId, action: 'kicked' };
  }

  static async timeout(guild: Guild, userId: string, durationMs: number, reason?: string) {
    const member = await guild.members.fetch(userId);
    await member.timeout(durationMs, reason);
    return { userId, action: 'timed_out', durationMs };
  }

  static async removeTimeout(guild: Guild, userId: string) {
    const member = await guild.members.fetch(userId);
    await member.timeout(null);
    return { userId, action: 'timeout_removed' };
  }

  // ── AutoMod ──

  static async createAutoModRule(guild: Guild, opts: {
    name: string;
    keywords: string[];
    action: 'block' | 'alert' | 'timeout';
    alertChannelId?: string;
    timeoutDuration?: number;
  }) {
    const actions: any[] = [];
    if (opts.action === 'block') {
      actions.push({ type: AutoModerationActionType.BlockMessage });
    }
    if (opts.action === 'alert' && opts.alertChannelId) {
      actions.push({ type: AutoModerationActionType.SendAlertMessage, metadata: { channelId: opts.alertChannelId } });
    }
    if (opts.action === 'timeout') {
      actions.push({ type: AutoModerationActionType.Timeout, metadata: { durationSeconds: opts.timeoutDuration ?? 300 } });
    }

    const rule = await guild.autoModerationRules.create({
      name: opts.name,
      eventType: AutoModerationRuleEventType.MessageSend,
      triggerType: AutoModerationRuleTriggerType.Keyword,
      triggerMetadata: { keywordFilter: opts.keywords },
      actions,
      enabled: true,
    });
    return { id: rule.id, name: rule.name };
  }

  static async listAutoModRules(guild: Guild) {
    const rules = await guild.autoModerationRules.fetch();
    return rules.map(r => ({
      id: r.id, name: r.name, enabled: r.enabled,
      triggerType: r.triggerType,
    }));
  }

  static async deleteAutoModRule(guild: Guild, ruleId: string) {
    await guild.autoModerationRules.delete(ruleId);
    return { deleted: ruleId };
  }

  // ── Message Purge ──

  static async purgeMessages(guild: Guild, channelId: string, count: number, opts?: { userId?: string }) {
    const ch = guild.channels.cache.get(channelId);
    if (!ch || !('bulkDelete' in ch)) throw new Error('Channel not found or not text');
    let messages = await (ch as any).messages.fetch({ limit: Math.min(count, 100) });
    if (opts?.userId) {
      messages = messages.filter((m: any) => m.author.id === opts.userId);
    }
    const deleted = await (ch as any).bulkDelete(messages, true);
    return { deletedCount: deleted.size };
  }

  // ── Custom Filters ──

  addFilter(rule: FilterRule) {
    this.filters.push(rule);
  }

  removeFilter(id: string) {
    this.filters = this.filters.filter(r => r.id !== id);
  }

  getFilters(): FilterRule[] {
    return [...this.filters];
  }
}
