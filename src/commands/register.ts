import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('register')
  .setDescription("Show this bot's agent:// registration info");

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const name = process.env.AGENT_NAME ?? 'bot';
  const port = process.env.AGENT_PORT ?? '3100';

  const embed = new EmbedBuilder()
    .setTitle('🤖 Bot Agent Info')
    .setColor(0x5865F2)
    .addFields(
      { name: 'Agent URI', value: `\`agent://${name}.discord\``, inline: true },
      { name: 'Endpoint', value: `\`http://0.0.0.0:${port}\``, inline: true },
      { name: 'Capabilities', value: 'discord-gateway, messaging, slash-commands' },
    )
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });
}
