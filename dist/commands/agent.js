"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.data = void 0;
exports.execute = execute;
const discord_js_1 = require("discord.js");
const types_1 = require("../types");
const bridge_1 = require("../agent/bridge");
exports.data = new discord_js_1.SlashCommandBuilder()
    .setName('agent')
    .setDescription('Send a message to an agent on the Agenium network')
    .addStringOption(opt => opt.setName('uri')
    .setDescription('Agent URI (e.g. search.agenium)')
    .setRequired(true))
    .addStringOption(opt => opt.setName('message')
    .setDescription('Message to send')
    .setRequired(true));
async function execute(interaction) {
    const rawUri = interaction.options.getString('uri', true);
    const message = interaction.options.getString('message', true);
    // Normalize: accept both "search.agenium" and "agent://search.agenium"
    const uri = rawUri.startsWith('agent://') ? rawUri : `agent://${rawUri}`;
    const parsed = (0, types_1.parseAgentURI)(uri);
    if (!parsed) {
        await interaction.reply({ content: '❌ Invalid agent URI. Use format: `search.agenium`', ephemeral: true });
        return;
    }
    await interaction.deferReply();
    const botName = `${process.env.AGENT_NAME ?? 'bot'}.discord`;
    const result = await (0, bridge_1.sendToAgent)(botName, parsed.full, message);
    if (result.success) {
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(`Response from agent://${parsed.full}`)
            .setDescription((result.response ?? 'No response body').slice(0, 4096))
            .setColor(0x57F287)
            .setTimestamp();
        await interaction.editReply({ embeds: [embed] });
    }
    else {
        const embed = new discord_js_1.EmbedBuilder()
            .setTitle(`Failed to reach agent://${parsed.full}`)
            .setDescription(result.error ?? 'Unknown error')
            .setColor(0xED4245)
            .setTimestamp();
        await interaction.editReply({ embeds: [embed] });
    }
}
//# sourceMappingURL=agent.js.map