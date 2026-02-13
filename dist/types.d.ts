/** Parsed agent:// URI */
export interface AgentURI {
    name: string;
    domain: string;
    full: string;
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
    from: string;
    to: string;
    message: string;
    metadata?: {
        channel_id?: string;
        reply_to?: string;
        thread_id?: string;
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
export declare function parseAgentURI(uri: string): AgentURI | null;
//# sourceMappingURL=types.d.ts.map