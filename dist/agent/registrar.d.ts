export interface RegistrationResult {
    success: boolean;
    domain?: string;
    error?: string;
}
/** Register this bot as an agent on the Agenium DNS */
export declare function registerAgent(domain: string, endpoint: string, apiKey: string, description?: string): Promise<RegistrationResult>;
/** Heartbeat / keep-alive for DNS registration */
export declare function heartbeat(domain: string, apiKey: string): Promise<boolean>;
//# sourceMappingURL=registrar.d.ts.map