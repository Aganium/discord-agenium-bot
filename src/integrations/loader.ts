import { Client } from 'discord.js';
import { ServerManagement } from './server-management';
import { Moderation } from './moderation';
import { Voice } from './voice';
import { ThreadsForums } from './threads-forums';
import { EventsScheduling } from './events-scheduling';
import { Webhooks } from './webhooks';
import { AppCommands } from './app-commands';
import { EmbedsComponents } from './embeds-components';
import { BotEcosystem } from './bot-ecosystem';

export interface Integration {
  name: string;
  capabilities: string[];
  init(client: Client): void | Promise<void>;
}

const integrations: Integration[] = [
  new ServerManagement(),
  new Moderation(),
  new Voice(),
  new ThreadsForums(),
  new EventsScheduling(),
  new Webhooks(),
  new AppCommands(),
  new EmbedsComponents(),
  new BotEcosystem(),
];

/** Load all integrations and return aggregated capabilities */
export async function loadIntegrations(client: Client): Promise<string[]> {
  const caps: string[] = [];
  for (const integration of integrations) {
    try {
      await integration.init(client);
      caps.push(...integration.capabilities);
      console.log(`[integration] Loaded: ${integration.name} (${integration.capabilities.length} capabilities)`);
    } catch (err) {
      console.error(`[integration] Failed to load ${integration.name}:`, err);
    }
  }
  return caps;
}

export { integrations };
