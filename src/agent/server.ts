import express from 'express';
import { Client } from 'discord.js';
import { AgentMessage } from '../types';
import { deliverToDiscord } from './bridge';
import { reportBug } from '../lib/bug-reporter';

/** Start the HTTP server that receives incoming agent:// messages */
export function startAgentServer(client: Client, port: number, capabilities?: string[]): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', agent: `${process.env.AGENT_NAME ?? 'bot'}.discord` });
  });

  // Agent card (A2A discovery)
  app.get('/.well-known/agent.json', (_req, res) => {
    res.json({
      name: `${process.env.AGENT_NAME ?? 'bot'}.discord`,
      description: 'Discord bot gateway for agent:// protocol',
      capabilities: capabilities ?? ['discord-gateway', 'messaging', 'slash-commands'],
      endpoint: `http://0.0.0.0:${port}`,
      protocol: 'agent://',
    });
  });

  // Receive messages from other agents
  app.post('/', async (req, res) => {
    const msg = req.body as Partial<AgentMessage>;

    if (!msg.from || !msg.message) {
      res.status(400).json({ error: 'Missing required fields: from, message' });
      return;
    }

    const result = await deliverToDiscord(client, {
      from: msg.from,
      to: msg.to ?? `agent://${process.env.AGENT_NAME}.discord`,
      message: msg.message,
      metadata: msg.metadata,
    });

    if (result.success) {
      res.json({ status: 'delivered' });
    } else {
      reportBug({ severity: 'medium', errorType: 'internal', errorCode: 'DELIVER_FAIL', message: result.error || 'Delivery failed', endpoint: '/', context: { from: msg.from } }, 'discord-agenium-bot');
      res.status(result.error?.includes('Rate limited') ? 429 : 500).json({ error: result.error });
    }
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`[agent-server] Listening on port ${port}`);
  });

  return app;
}
