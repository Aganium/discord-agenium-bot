import 'dotenv/config';
import { Client, GatewayIntentBits, REST, Routes, Collection, ChatInputCommandInteraction, Partials } from 'discord.js';
import { startAgentServer } from './agent/server';
import { registerAgent, heartbeat } from './agent/registrar';
import { loadIntegrations } from './integrations/loader';
import * as agentCmd from './commands/agent';
import * as discoverCmd from './commands/discover';
import * as registerCmd from './commands/register';

// Validate env
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const AGENT_API_KEY = process.env.AGENT_API_KEY;
const AGENT_NAME = process.env.AGENT_NAME ?? 'bot';
const AGENT_PORT = parseInt(process.env.AGENT_PORT ?? '3100', 10);

if (!DISCORD_TOKEN) {
  console.error('Missing DISCORD_TOKEN in environment');
  process.exit(1);
}

// Commands registry
const commands = new Collection<string, { data: any; execute: (i: ChatInputCommandInteraction) => Promise<void> }>();
commands.set(agentCmd.data.name, agentCmd);
commands.set(discoverCmd.data.name, discoverCmd);
commands.set(registerCmd.data.name, registerCmd);

// Discord client with all needed intents
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildScheduledEvents,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Reaction],
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const cmd = commands.get(interaction.commandName);
  if (!cmd) return;

  try {
    await cmd.execute(interaction);
  } catch (err) {
    console.error(`[command:${interaction.commandName}]`, err);
    const reply = { content: '❌ Command failed. Try again later.', ephemeral: true };
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(reply).catch(() => {});
    } else {
      await interaction.reply(reply).catch(() => {});
    }
  }
});

client.once('ready', async (c) => {
  console.log(`[discord] Logged in as ${c.user.tag}`);

  // Load all integrations
  const integrationCaps = await loadIntegrations(client);
  const allCapabilities = ['discord-gateway', 'messaging', 'slash-commands', ...integrationCaps];
  console.log(`[discord] Loaded ${integrationCaps.length} integration capabilities`);

  // Register slash commands
  const rest = new REST().setToken(DISCORD_TOKEN!);
  const body = [...commands.values()].map(c => c.data.toJSON());
  try {
    await rest.put(Routes.applicationCommands(c.user.id), { body });
    console.log(`[discord] Registered ${body.length} slash commands`);
  } catch (err) {
    console.error('[discord] Failed to register commands:', err);
  }

  // Start agent HTTP server (with integration capabilities in agent card)
  startAgentServer(client, AGENT_PORT, allCapabilities);

  // Register on Agenium DNS
  if (AGENT_API_KEY) {
    const domain = `${AGENT_NAME}.discord`;
    const endpoint = `http://0.0.0.0:${AGENT_PORT}`;
    const result = await registerAgent(domain, endpoint, AGENT_API_KEY, 'Discord bot gateway', allCapabilities);
    if (result.success) {
      console.log(`[dns] Registered as agent://${domain}`);
      setInterval(() => heartbeat(domain, AGENT_API_KEY!), 5 * 60_000);
    } else {
      console.error(`[dns] Registration failed: ${result.error}`);
    }
  }
});

client.login(DISCORD_TOKEN);
