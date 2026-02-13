"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliverToDiscord = deliverToDiscord;
exports.sendToAgent = sendToAgent;
const discord_js_1 = require("discord.js");
const types_1 = require("../types");
const resolver_1 = require("./resolver");
// Simple in-memory rate limiter: max 10 requests per 60s per sender
const rateLimits = new Map();
const RATE_LIMIT = 10;
const RATE_WINDOW = 60_000;
function checkRateLimit(key) {
    const now = Date.now();
    const entry = rateLimits.get(key);
    if (!entry || now > entry.resetAt) {
        rateLimits.set(key, { count: 1, resetAt: now + RATE_WINDOW });
        return true;
    }
    if (entry.count >= RATE_LIMIT)
        return false;
    entry.count++;
    return true;
}
/** Deliver an incoming agent message to a Discord channel */
async function deliverToDiscord(client, msg) {
    if (!checkRateLimit(msg.from)) {
        return { success: false, error: 'Rate limited' };
    }
    const channelId = msg.metadata?.channel_id || process.env.DEFAULT_CHANNEL_ID;
    if (!channelId) {
        return { success: false, error: 'No target channel specified and no DEFAULT_CHANNEL_ID set' };
    }
    try {
        const channel = await client.channels.fetch(channelId);
        if (!channel || !('send' in channel)) {
            return { success: false, error: 'Channel not found or not a text channel' };
        }
        const parsed = (0, types_1.parseAgentURI)(msg.from);
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(`Message from ${parsed?.full ?? msg.from}`)
            .setDescription(msg.message.slice(0, 4096))
            .setColor(0x5865F2)
            .setTimestamp()
            .setFooter({ text: `agent://${parsed?.full ?? 'unknown'}` });
        await channel.send({ embeds: [embed] });
        return { success: true };
    }
    catch (err) {
        return { success: false, error: String(err) };
    }
}
/** Send a message from Discord to a remote agent */
async function sendToAgent(from, toDomain, message) {
    const record = await (0, resolver_1.resolve)(toDomain);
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
            }),
        });
        if (!res.ok) {
            const body = await res.text();
            return { success: false, error: `HTTP ${res.status}: ${body}` };
        }
        const data = await res.json();
        return { success: true, response: data.response ?? data.message ?? JSON.stringify(data) };
    }
    catch (err) {
        return { success: false, error: String(err) };
    }
}
//# sourceMappingURL=bridge.js.map