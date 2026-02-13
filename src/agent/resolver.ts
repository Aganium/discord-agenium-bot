import { DNSRecord } from '../types';

const DNS_SERVER = process.env.DNS_SERVER || 'http://185.204.169.26:3000';

/** Resolve an agent domain to its endpoint via Agenium DNS */
export async function resolve(domain: string): Promise<DNSRecord | null> {
  try {
    const res = await fetch(`${DNS_SERVER}/resolve/${encodeURIComponent(domain)}`);
    if (!res.ok) return null;
    return await res.json() as DNSRecord;
  } catch (err) {
    console.error(`[resolver] Failed to resolve ${domain}:`, err);
    return null;
  }
}

/** List all registered agents */
export async function listAgents(): Promise<DNSRecord[]> {
  try {
    const res = await fetch(`${DNS_SERVER}/domains`);
    if (!res.ok) return [];
    const data = await res.json() as Record<string, unknown>;
    return Array.isArray(data) ? data as DNSRecord[] : ((data.domains ?? []) as DNSRecord[]);
  } catch (err) {
    console.error('[resolver] Failed to list agents:', err);
    return [];
  }
}
