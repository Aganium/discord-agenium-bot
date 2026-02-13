"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.data = void 0;
exports.execute = execute;
const discord_js_1 = require("discord.js");
exports.data = new discord_js_1.SlashCommandBuilder()
    .setName('register')
    .setDescription("Show this bot's agent:// registration info");
async function execute(interaction) {
    const name = process.env.AGENT_NAME ?? 'bot';
    const port = process.env.AGENT_PORT ?? '3100';
    const embed = new discord_js_1.EmbedBuilder()
        .setTitle('🤖 Bot Agent Info')
        .setColor(0x5865F2)
        .addFields({ name: 'Agent URI', value: `\`agent://${name}.discord\``, inline: true }, { name: 'Endpoint', value: `\`http://0.0.0.0:${port}\``, inline: true }, { name: 'Capabilities', value: 'discord-gateway, messaging, slash-commands' })
        .setTimestamp();
    await interaction.reply({ embeds: [embed] });
}
//# sourceMappingURL=register.js.map