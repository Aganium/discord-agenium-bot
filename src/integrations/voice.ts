import {
  Client, Guild, VoiceChannel, StageChannel, VoiceState,
  GatewayIntentBits, ChannelType,
} from 'discord.js';
import type { Integration } from './loader';

export interface VoiceStateChange {
  userId: string;
  username: string;
  oldChannelId: string | null;
  newChannelId: string | null;
  action: 'joined' | 'left' | 'moved' | 'muted' | 'deafened' | 'unmuted' | 'undeafened';
  timestamp: string;
}

export class Voice implements Integration {
  name = 'voice';
  capabilities = [
    'voice-state-events', 'voice-channel-list', 'voice-channel-members',
    'voice-move-member', 'voice-disconnect-member',
  ];

  private stateLog: VoiceStateChange[] = [];
  private maxLogSize = 500;

  init(client: Client) {
    client.on('voiceStateUpdate', (oldState, newState) => {
      const change = this.parseVoiceChange(oldState, newState);
      if (change) {
        this.stateLog.push(change);
        if (this.stateLog.length > this.maxLogSize) {
          this.stateLog = this.stateLog.slice(-this.maxLogSize);
        }
      }
    });
  }

  private parseVoiceChange(oldState: VoiceState, newState: VoiceState): VoiceStateChange | null {
    const userId = newState.id;
    const username = newState.member?.user.tag ?? 'unknown';
    const ts = new Date().toISOString();

    if (!oldState.channelId && newState.channelId) {
      return { userId, username, oldChannelId: null, newChannelId: newState.channelId, action: 'joined', timestamp: ts };
    }
    if (oldState.channelId && !newState.channelId) {
      return { userId, username, oldChannelId: oldState.channelId, newChannelId: null, action: 'left', timestamp: ts };
    }
    if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
      return { userId, username, oldChannelId: oldState.channelId, newChannelId: newState.channelId, action: 'moved', timestamp: ts };
    }
    if (!oldState.selfMute && newState.selfMute) {
      return { userId, username, oldChannelId: oldState.channelId, newChannelId: newState.channelId, action: 'muted', timestamp: ts };
    }
    if (oldState.selfMute && !newState.selfMute) {
      return { userId, username, oldChannelId: oldState.channelId, newChannelId: newState.channelId, action: 'unmuted', timestamp: ts };
    }
    return null;
  }

  getRecentStateChanges(limit = 50): VoiceStateChange[] {
    return this.stateLog.slice(-limit);
  }

  // ── Static helpers ──

  static listVoiceChannels(guild: Guild) {
    return guild.channels.cache
      .filter(c => c.type === ChannelType.GuildVoice || c.type === ChannelType.GuildStageVoice)
      .map(c => ({
        id: c.id,
        name: c.name,
        type: ChannelType[c.type],
        members: (c as VoiceChannel).members.map(m => ({ id: m.id, tag: m.user.tag })),
        userLimit: (c as VoiceChannel).userLimit,
      }));
  }

  static async moveMember(guild: Guild, userId: string, channelId: string) {
    const member = await guild.members.fetch(userId);
    await member.voice.setChannel(channelId);
    return { userId, movedTo: channelId };
  }

  static async disconnectMember(guild: Guild, userId: string) {
    const member = await guild.members.fetch(userId);
    await member.voice.disconnect();
    return { userId, action: 'disconnected' };
  }
}
