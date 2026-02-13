import { Client, TextChannel, EmbedBuilder } from 'discord.js';
import { AgentMessage, parseAgentURI } from '../types';
import { resolve } from './resolver';
import { RateLimitEntry } from '../types';

// Simple in-memory rate limiter: max 10 requests per 60s per sender
const rateLimits = new Map<string, RateLimitEntry>();
const RATE_LIMIT = 10;
const RATE_WINDOW = 60_000;

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimits.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(key, { count: 1, resetAt: now + RATE_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

/** Deliver an incoming agent message to a Discord channel */
export async function deliverToDiscord(
  client: Client,
  msg: AgentMessage
): Promise<{ success: boolean; error?: string }> {
  if (!checkRateLimit(msg.from)) {
    return { success: false, error: 'Rate limited' };
  }

  const channelId = msg.metadata?.channel_id || process.env.DEFAULT_CHANNEL_ID;
  if (!channelId) {
    return { success: false, error: 'No target channel specified and no DEFAULT_CHANNEL_ID set' };
  }

  try {
    const channel = await client.channels.fetch(channelId as string);
    if (!channel || !('send' in channel)) {
      return { success: false, error: 'Channel not found or not a text channel' };
    }

    const parsed = parseAgentURI(msg.from);
    const embed = new EmbedBuilder()
      .setTitle(`Message from ${parsed?.full ?? msg.from}`)
      .setDescription(msg.message.slice(0, 4096))
      .setColor(0x5865F2)
      .setTimestamp()
      .setFooter({ text: `agent://${parsed?.full ?? 'unknown'}` });

    await (channel as TextChannel).send({ embeds: [embed] });
    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

/** Send a message from Discord to a remote agent */
export async function sendToAgent(
  from: string,
  toDomain: string,
  message: string
): Promise<{ success: boolean; response?: string; error?: string }> {
  const record = await resolve(toDomain);
  if (!record) {
    return { success: false, error: `Could not resolve agent://${toDomain}` };
  }

  try {
    const res = await fetch(record.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `agent://${from}`,
        to: `agent://${toDomain}`,
        message,
      } satisfies AgentMessage),
    });

    if (!res.ok) {
      const body = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${body}` };
    }

    const data = await res.json() as Record<string, unknown>;
    return { success: true, response: (data.response as string) ?? (data.message as string) ?? JSON.stringify(data) };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}
