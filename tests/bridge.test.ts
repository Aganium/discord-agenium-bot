import { describe, it, expect } from 'vitest';
import { parseAgentURI } from '../src/types';

describe('parseAgentURI', () => {
  it('parses a full agent:// URI', () => {
    const result = parseAgentURI('agent://search.agenium');
    expect(result).toEqual({ name: 'search', domain: 'agenium', full: 'search.agenium' });
  });

  it('parses multi-level domains', () => {
    const result = parseAgentURI('agent://mybot.discord');
    expect(result).toEqual({ name: 'mybot', domain: 'discord', full: 'mybot.discord' });
  });

  it('returns null for invalid URIs', () => {
    expect(parseAgentURI('http://example.com')).toBeNull();
    expect(parseAgentURI('agent://')).toBeNull();
    expect(parseAgentURI('hello')).toBeNull();
    expect(parseAgentURI('')).toBeNull();
  });

  it('handles URIs with trailing path', () => {
    const result = parseAgentURI('agent://search.agenium/query');
    expect(result).toEqual({ name: 'search', domain: 'agenium', full: 'search.agenium' });
  });
});
