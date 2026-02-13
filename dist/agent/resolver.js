"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolve = resolve;
exports.listAgents = listAgents;
const DNS_SERVER = process.env.DNS_SERVER || 'http://185.204.169.26:3000';
/** Resolve an agent domain to its endpoint via Agenium DNS */
async function resolve(domain) {
    try {
        const res = await fetch(`${DNS_SERVER}/resolve/${encodeURIComponent(domain)}`);
        if (!res.ok)
            return null;
        return await res.json();
    }
    catch (err) {
        console.error(`[resolver] Failed to resolve ${domain}:`, err);
        return null;
    }
}
/** List all registered agents */
async function listAgents() {
    try {
        const res = await fetch(`${DNS_SERVER}/domains`);
        if (!res.ok)
            return [];
        const data = await res.json();
        return Array.isArray(data) ? data : (data.domains ?? []);
    }
    catch (err) {
        console.error('[resolver] Failed to list agents:', err);
        return [];
    }
}
//# sourceMappingURL=resolver.js.map