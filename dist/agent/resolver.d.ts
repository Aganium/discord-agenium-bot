import { DNSRecord } from '../types';
/** Resolve an agent domain to its endpoint via Agenium DNS */
export declare function resolve(domain: string): Promise<DNSRecord | null>;
/** List all registered agents */
export declare function listAgents(): Promise<DNSRecord[]>;
//# sourceMappingURL=resolver.d.ts.map