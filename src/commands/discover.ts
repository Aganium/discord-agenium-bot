import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { listAgents } from '../agent/resolver';

export const data = new SlashCommandBuilder()
  .setName('discover')
  .setDescription('List available agents on the Agenium network');

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply();

  const agents = await listAgents();

  if (agents.length === 0) {
    await interaction.editReply('No agents found on the network.');
    return;
  }

  const lines = agents.slice(0, 25).map(a =>
    `• \`agent://${a.domain}\`${a.description ? ` — ${a.description}` : ''}`
  );

  const embed = new EmbedBuilder()
    .setTitle('🌐 Agenium Agent Directory')
    .setDescription(lines.join('\n'))
    .setColor(0x5865F2)
    .setFooter({ text: `${agents.length} agent(s) registered` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
