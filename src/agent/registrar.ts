const DNS_SERVER = process.env.DNS_SERVER || 'http://185.204.169.26:3000';

export interface RegistrationResult {
  success: boolean;
  domain?: string;
  error?: string;
}

/** Register this bot as an agent on the Agenium DNS */
export async function registerAgent(
  domain: string,
  endpoint: string,
  apiKey: string,
  description = 'Discord bot gateway',
  capabilities?: string[]
): Promise<RegistrationResult> {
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
        capabilities: capabilities ?? ['discord-gateway', 'messaging', 'slash-commands'],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${body}` };
    }

    const data = await res.json() as Record<string, unknown>;
    return { success: true, domain: (data.domain as string) ?? domain };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

/** Heartbeat / keep-alive for DNS registration */
export async function heartbeat(domain: string, apiKey: string): Promise<boolean> {
  try {
    const res = await fetch(`${DNS_SERVER}/heartbeat/${encodeURIComponent(domain)}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}
