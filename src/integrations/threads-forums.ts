import {
  Client, Guild, ThreadChannel, ForumChannel, ChannelType,
  TextChannel, SortOrderType,
} from 'discord.js';
import type { Integration } from './loader';

export class ThreadsForums implements Integration {
  name = 'threads-forums';
  capabilities = [
    'thread-create', 'thread-archive', 'thread-unarchive', 'thread-delete', 'thread-list',
    'forum-post-create', 'forum-list-tags',
  ];

  init(_client: Client) {}

  static async createThread(guild: Guild, channelId: string, opts: {
    name: string; message?: string; autoArchiveDuration?: 60 | 1440 | 4320 | 10080;
  }) {
    const ch = guild.channels.cache.get(channelId);
    if (!ch || !('threads' in ch)) throw new Error('Channel not found or cannot have threads');
    const thread = await (ch as TextChannel).threads.create({
      name: opts.name,
      autoArchiveDuration: opts.autoArchiveDuration ?? 1440,
      reason: 'Created via agent integration',
    });
    if (opts.message) await thread.send(opts.message);
    return { id: thread.id, name: thread.name };
  }

  static async archiveThread(guild: Guild, threadId: string) {
    const thread = guild.channels.cache.get(threadId) as ThreadChannel | undefined;
    if (!thread?.isThread()) throw new Error('Thread not found');
    await thread.setArchived(true);
    return { id: thread.id, archived: true };
  }

  static async unarchiveThread(guild: Guild, threadId: string) {
    const thread = guild.channels.cache.get(threadId) as ThreadChannel | undefined;
    if (!thread?.isThread()) throw new Error('Thread not found');
    await thread.setArchived(false);
    return { id: thread.id, archived: false };
  }

  static async deleteThread(guild: Guild, threadId: string) {
    const thread = guild.channels.cache.get(threadId) as ThreadChannel | undefined;
    if (!thread?.isThread()) throw new Error('Thread not found');
    await thread.delete();
    return { deleted: threadId };
  }

  static async listThreads(guild: Guild, channelId?: string) {
    const fetched = await guild.channels.fetchActiveThreads();
    let threads = [...fetched.threads.values()];
    if (channelId) threads = threads.filter(t => t.parentId === channelId);
    return threads.map(t => ({
      id: t.id, name: t.name, parentId: t.parentId,
      memberCount: t.memberCount, messageCount: t.messageCount,
      archived: t.archived, locked: t.locked,
    }));
  }

  // ── Forum Posts ──

  static async createForumPost(guild: Guild, forumChannelId: string, opts: {
    name: string; content: string; appliedTags?: string[];
  }) {
    const ch = guild.channels.cache.get(forumChannelId);
    if (!ch || ch.type !== ChannelType.GuildForum) throw new Error('Not a forum channel');
    const forum = ch as ForumChannel;
    const thread = await forum.threads.create({
      name: opts.name,
      message: { content: opts.content },
      appliedTags: opts.appliedTags,
    });
    return { id: thread.id, name: thread.name };
  }

  static listForumTags(guild: Guild, forumChannelId: string) {
    const ch = guild.channels.cache.get(forumChannelId);
    if (!ch || ch.type !== ChannelType.GuildForum) throw new Error('Not a forum channel');
    return (ch as ForumChannel).availableTags.map(t => ({
      id: t.id, name: t.name, emoji: t.emoji?.name ?? null, moderated: t.moderated,
    }));
  }
}
