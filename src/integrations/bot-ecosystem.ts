import {
  Client, Guild, TextChannel, EmbedBuilder, Message,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder,
  ChannelType, MessageActionRowComponentBuilder,
} from 'discord.js';
import type { Integration } from './loader';
import { EmbedsComponents } from './embeds-components';

// ── Ticket System (Ticketool-style) ──

interface Ticket {
  id: string;
  channelId: string;
  userId: string;
  subject: string;
  status: 'open' | 'claimed' | 'closed';
  claimedBy?: string;
  createdAt: string;
  messages: Array<{ author: string; content: string; timestamp: string }>;
}

// ── Leveling / XP ──

interface UserXP {
  userId: string;
  guildId: string;
  xp: number;
  level: number;
  messageCount: number;
  lastXpAt: number;
}

// ── Reaction Roles ──

interface ReactionRoleMapping {
  messageId: string;
  channelId: string;
  emoji: string;
  roleId: string;
}

// ── Music Queue ──

interface QueueItem {
  title: string;
  url: string;
  requestedBy: string;
  duration?: number;
}

export class BotEcosystem implements Integration {
  name = 'bot-ecosystem';
  capabilities = [
    'tickets-create', 'tickets-close', 'tickets-claim', 'tickets-list',
    'leveling-xp-query', 'leveling-leaderboard', 'leveling-set-xp',
    'reaction-roles-add', 'reaction-roles-remove', 'reaction-roles-list',
    'music-queue-list', 'music-queue-add', 'music-queue-skip', 'music-queue-clear',
    'mee6-compat', 'carlbot-compat',
  ];

  private tickets = new Map<string, Ticket>();
  private userXP = new Map<string, UserXP>();
  private reactionRoles: ReactionRoleMapping[] = [];
  private musicQueue: QueueItem[] = [];
  private ticketCounter = 0;

  init(client: Client) {
    // XP on message
    client.on('messageCreate', (msg) => {
      if (msg.author.bot || !msg.guild) return;
      this.addXP(msg.author.id, msg.guild.id, this.randomXP());
    });

    // Reaction roles
    client.on('messageReactionAdd', async (reaction, user) => {
      if (user.bot) return;
      const mapping = this.reactionRoles.find(
        r => r.messageId === reaction.message.id && r.emoji === (reaction.emoji.id ?? reaction.emoji.name)
      );
      if (mapping) {
        const guild = reaction.message.guild;
        if (!guild) return;
        const member = await guild.members.fetch(user.id).catch(() => null);
        if (member) await member.roles.add(mapping.roleId).catch(() => {});
      }
    });

    client.on('messageReactionRemove', async (reaction, user) => {
      if (user.bot) return;
      const mapping = this.reactionRoles.find(
        r => r.messageId === reaction.message.id && r.emoji === (reaction.emoji.id ?? reaction.emoji.name)
      );
      if (mapping) {
        const guild = reaction.message.guild;
        if (!guild) return;
        const member = await guild.members.fetch(user.id).catch(() => null);
        if (member) await member.roles.remove(mapping.roleId).catch(() => {});
      }
    });

    // Handle ticket buttons
    client.on('interactionCreate', async (interaction) => {
      if (!interaction.isButton()) return;
      if (interaction.customId === 'ticket:create') {
        await this.handleTicketCreate(interaction as any);
      } else if (interaction.customId.startsWith('ticket:close:')) {
        const ticketId = interaction.customId.split(':')[2];
        await this.closeTicket(ticketId);
        await (interaction as any).reply({ content: '🔒 Ticket closed.', ephemeral: true });
      } else if (interaction.customId.startsWith('ticket:claim:')) {
        const ticketId = interaction.customId.split(':')[2];
        await this.claimTicket(ticketId, interaction.user.id);
        await (interaction as any).reply({ content: '✅ You claimed this ticket.', ephemeral: true });
      }
    });
  }

  // ── Tickets ──

  async createTicketPanel(guild: Guild, channelId: string) {
    const ch = guild.channels.cache.get(channelId) as TextChannel;
    if (!ch) throw new Error('Channel not found');

    const embed = EmbedsComponents.createEmbed({
      title: '🎫 Support Tickets',
      description: 'Click the button below to create a support ticket.\nAn agent will assist you shortly.',
      color: 0x5865F2,
    });
    const row = EmbedsComponents.createButtons([
      { customId: 'ticket:create', label: 'Create Ticket', style: 'success', emoji: '🎫' },
    ]);
    await ch.send({ embeds: [embed], components: [row] });
    return { sent: true };
  }

  private async handleTicketCreate(interaction: any) {
    const guild = interaction.guild;
    if (!guild) return;

    this.ticketCounter++;
    const ticketId = `ticket-${this.ticketCounter}`;

    const ch = await guild.channels.create({
      name: ticketId,
      type: ChannelType.GuildText,
      parent: process.env.TICKET_CATEGORY_ID || undefined,
      permissionOverwrites: [
        { id: guild.id, deny: ['ViewChannel'] },
        { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages'] },
      ],
    });

    const ticket: Ticket = {
      id: ticketId, channelId: ch.id, userId: interaction.user.id,
      subject: 'New ticket', status: 'open', createdAt: new Date().toISOString(), messages: [],
    };
    this.tickets.set(ticketId, ticket);

    const row = EmbedsComponents.createButtons([
      { customId: `ticket:claim:${ticketId}`, label: 'Claim', style: 'primary', emoji: '✋' },
      { customId: `ticket:close:${ticketId}`, label: 'Close', style: 'danger', emoji: '🔒' },
    ]);
    await ch.send({
      content: `<@${interaction.user.id}> Welcome! Describe your issue and an agent will help you.`,
      components: [row],
    });

    await interaction.reply({ content: `Ticket created: <#${ch.id}>`, ephemeral: true });
    return ticket;
  }

  closeTicket(ticketId: string) {
    const ticket = this.tickets.get(ticketId);
    if (ticket) ticket.status = 'closed';
    return ticket;
  }

  claimTicket(ticketId: string, agentUserId: string) {
    const ticket = this.tickets.get(ticketId);
    if (ticket) { ticket.status = 'claimed'; ticket.claimedBy = agentUserId; }
    return ticket;
  }

  listTickets(status?: 'open' | 'claimed' | 'closed') {
    const all = [...this.tickets.values()];
    return status ? all.filter(t => t.status === status) : all;
  }

  // ── XP / Leveling ──

  private randomXP() { return 15 + Math.floor(Math.random() * 25); }

  private xpForLevel(level: number) { return 5 * level * level + 50 * level + 100; }

  addXP(userId: string, guildId: string, amount: number) {
    const key = `${guildId}:${userId}`;
    const now = Date.now();
    let entry = this.userXP.get(key);
    if (!entry) {
      entry = { userId, guildId, xp: 0, level: 0, messageCount: 0, lastXpAt: 0 };
      this.userXP.set(key, entry);
    }
    // Cooldown: 60s between XP gains
    if (now - entry.lastXpAt < 60_000) { entry.messageCount++; return entry; }
    entry.xp += amount;
    entry.messageCount++;
    entry.lastXpAt = now;
    // Level up check
    while (entry.xp >= this.xpForLevel(entry.level)) {
      entry.xp -= this.xpForLevel(entry.level);
      entry.level++;
    }
    return entry;
  }

  getXP(userId: string, guildId: string): UserXP | null {
    return this.userXP.get(`${guildId}:${userId}`) ?? null;
  }

  setXP(userId: string, guildId: string, xp: number, level: number) {
    const key = `${guildId}:${userId}`;
    this.userXP.set(key, { userId, guildId, xp, level, messageCount: 0, lastXpAt: 0 });
  }

  getLeaderboard(guildId: string, limit = 10) {
    return [...this.userXP.values()]
      .filter(e => e.guildId === guildId)
      .sort((a, b) => (b.level * 100000 + b.xp) - (a.level * 100000 + a.xp))
      .slice(0, limit);
  }

  // ── Reaction Roles ──

  addReactionRole(mapping: ReactionRoleMapping) {
    this.reactionRoles.push(mapping);
  }

  removeReactionRole(messageId: string, emoji: string) {
    this.reactionRoles = this.reactionRoles.filter(
      r => !(r.messageId === messageId && r.emoji === emoji)
    );
  }

  listReactionRoles() {
    return [...this.reactionRoles];
  }

  // ── Music Queue ──

  addToQueue(item: QueueItem) {
    this.musicQueue.push(item);
    return { position: this.musicQueue.length };
  }

  skipCurrent() {
    return this.musicQueue.shift() ?? null;
  }

  clearQueue() {
    const count = this.musicQueue.length;
    this.musicQueue = [];
    return { cleared: count };
  }

  getQueue() {
    return [...this.musicQueue];
  }

  // ── MEE6 / Carl-bot Compatibility ──

  /** MEE6-compatible leaderboard API response format */
  getMEE6Leaderboard(guildId: string) {
    const lb = this.getLeaderboard(guildId, 100);
    return {
      players: lb.map((e, i) => ({
        id: e.userId, level: e.level, xp: e.xp,
        message_count: e.messageCount, rank: i + 1,
      })),
    };
  }

  /** Carl-bot compatible moderation action format */
  static formatModAction(action: string, userId: string, moderatorId: string, reason?: string) {
    return {
      type: action, user_id: userId, moderator_id: moderatorId,
      reason: reason ?? 'No reason provided',
      timestamp: new Date().toISOString(),
    };
  }
}
