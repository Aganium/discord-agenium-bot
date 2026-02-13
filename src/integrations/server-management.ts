import {
  Client, Guild, GuildChannel, Role, PermissionsBitField,
  ChannelType, GuildAuditLogsEntry, AuditLogEvent,
  CategoryChannel, TextChannel, VoiceChannel,
  OverwriteResolvable, GuildChannelCreateOptions,
} from 'discord.js';
import type { Integration } from './loader';

export class ServerManagement implements Integration {
  name = 'server-management';
  capabilities = [
    'channel-create', 'channel-delete', 'channel-edit', 'channel-list',
    'role-create', 'role-delete', 'role-edit', 'role-assign', 'role-list',
    'permission-manage', 'audit-log-read',
  ];

  init(_client: Client) {
    // No event listeners needed — all on-demand
  }

  // ── Channels ──

  static async listChannels(guild: Guild) {
    return guild.channels.cache.map(c => ({
      id: c.id, name: c.name, type: ChannelType[c.type],
      parent: c.parentId ?? null, position: 'position' in c ? (c as any).position : 0,
    }));
  }

  static async createChannel(guild: Guild, opts: {
    name: string; type?: ChannelType; parent?: string;
    topic?: string; permissionOverwrites?: OverwriteResolvable[];
  }) {
    const ch = await guild.channels.create({
      name: opts.name,
      type: opts.type ?? ChannelType.GuildText,
      parent: opts.parent,
      topic: opts.topic,
      permissionOverwrites: opts.permissionOverwrites,
    } as GuildChannelCreateOptions);
    return { id: ch.id, name: ch.name };
  }

  static async deleteChannel(guild: Guild, channelId: string, reason?: string) {
    const ch = guild.channels.cache.get(channelId);
    if (!ch) throw new Error('Channel not found');
    await ch.delete(reason);
    return { deleted: channelId };
  }

  static async editChannel(guild: Guild, channelId: string, opts: {
    name?: string; topic?: string; position?: number; parent?: string | null;
  }) {
    const ch = guild.channels.cache.get(channelId);
    if (!ch || !('edit' in ch)) throw new Error('Channel not found or not editable');
    await (ch as TextChannel).edit(opts as any);
    return { id: ch.id, name: ch.name };
  }

  // ── Roles ──

  static async listRoles(guild: Guild) {
    return guild.roles.cache.map(r => ({
      id: r.id, name: r.name, color: r.hexColor,
      position: r.position, permissions: r.permissions.bitfield.toString(),
      memberCount: r.members.size,
    }));
  }

  static async createRole(guild: Guild, opts: {
    name: string; color?: string; permissions?: bigint; hoist?: boolean; mentionable?: boolean;
  }) {
    const role = await guild.roles.create({
      name: opts.name,
      color: (opts.color as any) ?? undefined,
      permissions: opts.permissions,
      hoist: opts.hoist,
      mentionable: opts.mentionable,
    });
    return { id: role.id, name: role.name };
  }

  static async deleteRole(guild: Guild, roleId: string, reason?: string) {
    const role = guild.roles.cache.get(roleId);
    if (!role) throw new Error('Role not found');
    await role.delete(reason);
    return { deleted: roleId };
  }

  static async assignRole(guild: Guild, userId: string, roleId: string) {
    const member = await guild.members.fetch(userId);
    await member.roles.add(roleId);
    return { userId, roleId, action: 'added' };
  }

  static async removeRole(guild: Guild, userId: string, roleId: string) {
    const member = await guild.members.fetch(userId);
    await member.roles.remove(roleId);
    return { userId, roleId, action: 'removed' };
  }

  // ── Permissions ──

  static async setChannelPermission(guild: Guild, channelId: string, targetId: string, opts: {
    allow?: bigint; deny?: bigint; type: 'role' | 'member';
  }) {
    const ch = guild.channels.cache.get(channelId);
    if (!ch || !('permissionOverwrites' in ch)) throw new Error('Channel not found');
    await (ch as TextChannel).permissionOverwrites.edit(targetId, {}, {
      type: opts.type === 'role' ? 0 : 1,
    });
    return { channelId, targetId };
  }

  // ── Audit Logs ──

  static async getAuditLogs(guild: Guild, opts?: {
    type?: AuditLogEvent; limit?: number; userId?: string;
  }) {
    const logs = await guild.fetchAuditLogs({
      type: opts?.type,
      limit: opts?.limit ?? 25,
    });
    return logs.entries.map(e => ({
      id: e.id,
      action: AuditLogEvent[e.action],
      executor: e.executor?.tag ?? 'unknown',
      target: e.targetId,
      reason: e.reason,
      createdAt: e.createdAt.toISOString(),
    }));
  }
}
