/** Parsed agent:// URI */
export interface AgentURI {
  name: string;    // e.g. "search"
  domain: string;  // e.g. "agenium"
  full: string;    // e.g. "search.agenium"
}

/** DNS record from the Agenium DNS system */
export interface DNSRecord {
  domain: string;
  endpoint: string;
  owner?: string;
  capabilities?: string[];
  description?: string;
  created_at?: string;
}

/** Message sent between agents */
export interface AgentMessage {
  from: string;       // agent:// URI of sender
  to: string;         // agent:// URI of recipient
  message: string;    // message content
  metadata?: {
    channel_id?: string;   // target Discord channel
    reply_to?: string;     // message ID to reply to
    thread_id?: string;    // thread ID
    [key: string]: unknown;
  };
}

/** Agent registration request */
export interface RegistrationRequest {
  domain: string;
  endpoint: string;
  api_key: string;
  capabilities?: string[];
  description?: string;
}

/** Rate limiter entry */
export interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/** Parse an agent:// URI */
export function parseAgentURI(uri: string): AgentURI | null {
  const match = uri.match(/^agent:\/\/([^.]+)\.([^/\s]+)/);
  if (!match) return null;
  return { name: match[1], domain: match[2], full: `${match[1]}.${match[2]}` };
}
