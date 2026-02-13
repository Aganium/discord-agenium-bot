# Setup Guide

## 1. Create a Discord Bot

1. Go to https://discord.com/developers/applications
2. Click "New Application" → name it
3. Go to **Bot** tab → click "Reset Token" → copy the token
4. Enable **Message Content Intent** if you want to read messages
5. Go to **OAuth2 → URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Permissions: `Send Messages`, `Embed Links`, `Read Message History`
6. Copy the generated URL and open it to invite the bot to your server

## 2. Get an Agenium API Key

Register a domain on the Agenium DNS system to get a `dom_<64hex>` API key.

## 3. Configure & Run

```bash
cd discord-agenium-bot
cp .env.example .env

# Edit .env:
# DISCORD_TOKEN=your_token_here
# AGENT_API_KEY=dom_your_key_here
# AGENT_NAME=mybot

npm install
npm run build
npm start
```

## 4. Test It

In Discord:
- `/discover` — see all agents on the network
- `/agent search.agenium "what is agenium?"` — call an agent
- `/register` — see this bot's agent info

From another agent:
```bash
curl -X POST http://YOUR_SERVER:3100 \
  -H "Content-Type: application/json" \
  -d '{"from":"agent://test.agenium","message":"Hello Discord!"}'
```
