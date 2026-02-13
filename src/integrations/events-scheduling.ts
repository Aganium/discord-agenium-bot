import {
  Client, Guild, GuildScheduledEvent, GuildScheduledEventPrivacyLevel,
  GuildScheduledEventEntityType, GuildScheduledEventStatus,
} from 'discord.js';
import type { Integration } from './loader';

export class EventsScheduling implements Integration {
  name = 'events-scheduling';
  capabilities = [
    'event-create', 'event-edit', 'event-delete', 'event-list',
    'event-rsvp-list', 'event-start', 'event-end',
  ];

  init(client: Client) {
    client.on('guildScheduledEventCreate', (event) => {
      console.log(`[events] Created: ${event.name} (${event.id})`);
    });
    client.on('guildScheduledEventUserAdd', (event, user) => {
      console.log(`[events] RSVP: ${user.tag} → ${event.name}`);
    });
  }

  static async createEvent(guild: Guild, opts: {
    name: string;
    description?: string;
    scheduledStartTime: Date;
    scheduledEndTime?: Date;
    location?: string;
    channelId?: string;
    entityType?: 'voice' | 'stage' | 'external';
  }) {
    const typeMap = {
      voice: GuildScheduledEventEntityType.Voice,
      stage: GuildScheduledEventEntityType.StageInstance,
      external: GuildScheduledEventEntityType.External,
    };
    const entityType = typeMap[opts.entityType ?? 'external'] ?? GuildScheduledEventEntityType.External;

    const createOpts: any = {
      name: opts.name,
      description: opts.description,
      scheduledStartTime: opts.scheduledStartTime,
      scheduledEndTime: opts.scheduledEndTime,
      privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
      entityType,
    };

    if (entityType === GuildScheduledEventEntityType.External) {
      createOpts.entityMetadata = { location: opts.location ?? 'TBD' };
      if (!opts.scheduledEndTime) {
        createOpts.scheduledEndTime = new Date(opts.scheduledStartTime.getTime() + 3600_000);
      }
    } else {
      createOpts.channel = opts.channelId;
    }

    const event = await guild.scheduledEvents.create(createOpts);
    return { id: event.id, name: event.name, url: event.url };
  }

  static async listEvents(guild: Guild) {
    const events = await guild.scheduledEvents.fetch();
    return events.map(e => ({
      id: e.id, name: e.name, description: e.description,
      status: GuildScheduledEventStatus[e.status],
      start: e.scheduledStartAt?.toISOString(),
      end: e.scheduledEndAt?.toISOString(),
      userCount: e.userCount,
      url: e.url,
    }));
  }

  static async deleteEvent(guild: Guild, eventId: string) {
    const event = await guild.scheduledEvents.fetch(eventId);
    await event.delete();
    return { deleted: eventId };
  }

  static async getRSVPs(guild: Guild, eventId: string) {
    const event = await guild.scheduledEvents.fetch(eventId);
    const users = await event.fetchSubscribers();
    return users.map(u => ({ id: u.user.id, tag: u.user.tag }));
  }

  static async startEvent(guild: Guild, eventId: string) {
    const event = await guild.scheduledEvents.fetch(eventId);
    await event.setStatus(GuildScheduledEventStatus.Active);
    return { id: eventId, status: 'active' };
  }

  static async endEvent(guild: Guild, eventId: string) {
    const event = await guild.scheduledEvents.fetch(eventId);
    await event.setStatus(GuildScheduledEventStatus.Completed);
    return { id: eventId, status: 'completed' };
  }
}
