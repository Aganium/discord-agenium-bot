"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.data = void 0;
exports.execute = execute;
const discord_js_1 = require("discord.js");
const resolver_1 = require("../agent/resolver");
exports.data = new discord_js_1.SlashCommandBuilder()
    .setName('discover')
    .setDescription('List available agents on the Agenium network');
async function execute(interaction) {
    await interaction.deferReply();
    const agents = await (0, resolver_1.listAgents)();
    if (agents.length === 0) {
        await interaction.editReply('No agents found on the network.');
        return;
    }
    const lines = agents.slice(0, 25).map(a => `• \`agent://${a.domain}\`${a.description ? ` — ${a.description}` : ''}`);
    const embed = new discord_js_1.EmbedBuilder()
        .setTitle('🌐 Agenium Agent Directory')
        .setDescription(lines.join('\n'))
        .setColor(0x5865F2)
        .setFooter({ text: `${agents.length} agent(s) registered` })
        .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
}
//# sourceMappingURL=discover.js.map