"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startAgentServer = startAgentServer;
const express_1 = __importDefault(require("express"));
const bridge_1 = require("./bridge");
/** Start the HTTP server that receives incoming agent:// messages */
function startAgentServer(client, port) {
    const app = (0, express_1.default)();
    app.use(express_1.default.json({ limit: '1mb' }));
    // Health check
    app.get('/health', (_req, res) => {
        res.json({ status: 'ok', agent: `${process.env.AGENT_NAME ?? 'bot'}.discord` });
    });
    // Agent card (A2A discovery)
    app.get('/.well-known/agent.json', (_req, res) => {
        res.json({
            name: `${process.env.AGENT_NAME ?? 'bot'}.discord`,
            description: 'Discord bot gateway for agent:// protocol',
            capabilities: ['discord-gateway', 'messaging', 'slash-commands'],
            endpoint: `http://0.0.0.0:${port}`,
            protocol: 'agent://',
        });
    });
    // Receive messages from other agents
    app.post('/', async (req, res) => {
        const msg = req.body;
        if (!msg.from || !msg.message) {
            res.status(400).json({ error: 'Missing required fields: from, message' });
            return;
        }
        const result = await (0, bridge_1.deliverToDiscord)(client, {
            from: msg.from,
            to: msg.to ?? `agent://${process.env.AGENT_NAME}.discord`,
            message: msg.message,
            metadata: msg.metadata,
        });
        if (result.success) {
            res.json({ status: 'delivered' });
        }
        else {
            res.status(result.error?.includes('Rate limited') ? 429 : 500).json({ error: result.error });
        }
    });
    app.listen(port, '0.0.0.0', () => {
        console.log(`[agent-server] Listening on port ${port}`);
    });
    return app;
}
//# sourceMappingURL=server.js.map