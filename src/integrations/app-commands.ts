import {
  Client, REST, Routes, SlashCommandBuilder,
  ChatInputCommandInteraction, Collection,
} from 'discord.js';
import type { Integration } from './loader';

export interface DynamicCommand {
  name: string;
  description: string;
  options?: Array<{
    name: string; description: string;
    type: 'string' | 'integer' | 'boolean' | 'user' | 'channel' | 'role';
    required?: boolean;
    choices?: Array<{ name: string; value: string }>;
  }>;
  handler: (interaction: ChatInputCommandInteraction) => Promise<void>;
}

export class AppCommands implements Integration {
  name = 'app-commands';
  capabilities = [
    'dynamic-command-register', 'dynamic-command-unregister',
    'command-list', 'context-menu-commands',
  ];

  private dynamicCommands = new Collection<string, DynamicCommand>();

  init(client: Client) {
    client.on('interactionCreate', async (interaction) => {
      if (!interaction.isChatInputCommand()) return;
      const cmd = this.dynamicCommands.get(interaction.commandName);
      if (!cmd) return;
      try {
        await cmd.handler(interaction);
      } catch (err) {
        console.error(`[app-commands] Error in ${interaction.commandName}:`, err);
        const msg = { content: '❌ Command failed', ephemeral: true };
        if (interaction.deferred || interaction.replied) {
          await interaction.editReply(msg).catch(() => {});
        } else {
          await interaction.reply(msg).catch(() => {});
        }
      }
    });
  }

  /** Register a dynamic slash command from agent capabilities */
  async registerCommand(client: Client, cmd: DynamicCommand) {
    this.dynamicCommands.set(cmd.name, cmd);
    console.log(`[app-commands] Registered dynamic command: /${cmd.name}`);
  }

  unregisterCommand(name: string) {
    this.dynamicCommands.delete(name);
  }

  listCommands(): string[] {
    return [...this.dynamicCommands.keys()];
  }

  /** Sync all dynamic commands to Discord API */
  async syncToDiscord(client: Client) {
    if (!client.user) throw new Error('Client not ready');
    const token = process.env.DISCORD_TOKEN;
    if (!token) throw new Error('No DISCORD_TOKEN');

    const rest = new REST().setToken(token);
    const builders = [...this.dynamicCommands.values()].map(cmd => {
      const b = new SlashCommandBuilder()
        .setName(cmd.name)
        .setDescription(cmd.description);
      for (const opt of cmd.options ?? []) {
        const addOpt = (o: any) => o.setName(opt.name).setDescription(opt.description).setRequired(opt.required ?? false);
        switch (opt.type) {
          case 'string': b.addStringOption(addOpt); break;
          case 'integer': b.addIntegerOption(addOpt); break;
          case 'boolean': b.addBooleanOption(addOpt); break;
          case 'user': b.addUserOption(addOpt); break;
          case 'channel': b.addChannelOption(addOpt); break;
          case 'role': b.addRoleOption(addOpt); break;
        }
      }
      return b.toJSON();
    });

    await rest.put(Routes.applicationCommands(client.user.id), { body: builders });
    return { synced: builders.length };
  }
}
