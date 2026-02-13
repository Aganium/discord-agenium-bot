"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const discord_js_1 = require("discord.js");
const server_1 = require("./agent/server");
const registrar_1 = require("./agent/registrar");
const agentCmd = __importStar(require("./commands/agent"));
const discoverCmd = __importStar(require("./commands/discover"));
const registerCmd = __importStar(require("./commands/register"));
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
const commands = new discord_js_1.Collection();
commands.set(agentCmd.data.name, agentCmd);
commands.set(discoverCmd.data.name, discoverCmd);
commands.set(registerCmd.data.name, registerCmd);
// Discord client
const client = new discord_js_1.Client({
    intents: [discord_js_1.GatewayIntentBits.Guilds],
});
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand())
        return;
    const cmd = commands.get(interaction.commandName);
    if (!cmd)
        return;
    try {
        await cmd.execute(interaction);
    }
    catch (err) {
        console.error(`[command:${interaction.commandName}]`, err);
        const reply = { content: '❌ Command failed. Try again later.', ephemeral: true };
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply(reply).catch(() => { });
        }
        else {
            await interaction.reply(reply).catch(() => { });
        }
    }
});
client.once('ready', async (c) => {
    console.log(`[discord] Logged in as ${c.user.tag}`);
    // Register slash commands
    const rest = new discord_js_1.REST().setToken(DISCORD_TOKEN);
    const body = [...commands.values()].map(c => c.data.toJSON());
    try {
        await rest.put(discord_js_1.Routes.applicationCommands(c.user.id), { body });
        console.log(`[discord] Registered ${body.length} slash commands`);
    }
    catch (err) {
        console.error('[discord] Failed to register commands:', err);
    }
    // Start agent HTTP server
    (0, server_1.startAgentServer)(client, AGENT_PORT);
    // Register on Agenium DNS
    if (AGENT_API_KEY) {
        const domain = `${AGENT_NAME}.discord`;
        const endpoint = `http://0.0.0.0:${AGENT_PORT}`;
        const result = await (0, registrar_1.registerAgent)(domain, endpoint, AGENT_API_KEY);
        if (result.success) {
            console.log(`[dns] Registered as agent://${domain}`);
            // Heartbeat every 5 minutes
            setInterval(() => (0, registrar_1.heartbeat)(domain, AGENT_API_KEY), 5 * 60_000);
        }
        else {
            console.error(`[dns] Registration failed: ${result.error}`);
        }
    }
});
client.login(DISCORD_TOKEN);
//# sourceMappingURL=index.js.map