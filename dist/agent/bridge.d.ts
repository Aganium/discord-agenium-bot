import { Client } from 'discord.js';
import { AgentMessage } from '../types';
/** Deliver an incoming agent message to a Discord channel */
export declare function deliverToDiscord(client: Client, msg: AgentMessage): Promise<{
    success: boolean;
    error?: string;
}>;
/** Send a message from Discord to a remote agent */
export declare function sendToAgent(from: string, toDomain: string, message: string): Promise<{
    success: boolean;
    response?: string;
    error?: string;
}>;
//# sourceMappingURL=bridge.d.ts.map