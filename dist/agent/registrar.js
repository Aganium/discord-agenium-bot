"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerAgent = registerAgent;
exports.heartbeat = heartbeat;
const DNS_SERVER = process.env.DNS_SERVER || 'http://185.204.169.26:3000';
/** Register this bot as an agent on the Agenium DNS */
async function registerAgent(domain, endpoint, apiKey, description = 'Discord bot gateway') {
    try {
        const res = await fetch(`${DNS_SERVER}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                domain,
                endpoint,
                description,
                capabilities: ['discord-gateway', 'messaging', 'slash-commands'],
            }),
        });
        if (!res.ok) {
            const body = await res.text();
            return { success: false, error: `HTTP ${res.status}: ${body}` };
        }
        const data = await res.json();
        return { success: true, domain: data.domain ?? domain };
    }
    catch (err) {
        return { success: false, error: String(err) };
    }
}
/** Heartbeat / keep-alive for DNS registration */
async function heartbeat(domain, apiKey) {
    try {
        const res = await fetch(`${DNS_SERVER}/heartbeat/${encodeURIComponent(domain)}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${apiKey}` },
        });
        return res.ok;
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=registrar.js.map