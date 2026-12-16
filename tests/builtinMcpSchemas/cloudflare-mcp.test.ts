import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.cloudflare.com';
const PATH = '/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = ['docs', 'search', 'whoami', 'workers_diagram', 'd1_studio'];

const WRITE_TOOLS = ['execute', 'submit_feedback'];

const FINE_GRAINED: Record<string, string[]> = {
  'cloudflare-mcp-read-docs': ['docs', 'search'],
  'cloudflare-mcp-read-identity': ['whoami'],
  'cloudflare-mcp-read-workers': ['workers_diagram'],
  'cloudflare-mcp-read-d1': ['d1_studio'],
  'cloudflare-mcp-execute-code': ['execute'],
  'cloudflare-mcp-send-feedback': ['submit_feedback'],
};

describe('builtin schemas: cloudflare-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('cloudflare-mcp-api', makeRequest({ domain: DOMAIN }))).toBe(true);
    expect(matches('cloudflare-mcp-api', makeRequest({ domain: 'api.cloudflare.com' }))).toBe(
      false
    );
    expect(matches('cloudflare-mcp-api', makeRequest({ domain: 'docs.mcp.cloudflare.com' }))).toBe(
      false
    );
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('cloudflare-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('cloudflare-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('cloudflare-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('cloudflare-mcp-session', toolRequest('docs'))).toBe(false);
    expect(matches('cloudflare-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('cloudflare-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('cloudflare-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('cloudflare-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('cloudflare-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('cloudflare-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('cloudflare-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('cloudflare-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('cloudflare-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('cloudflare-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'cloudflare-mcp-api',
        'cloudflare-mcp-session',
        'cloudflare-mcp-read-all',
        'cloudflare-mcp-write-all',
        ...Object.keys(FINE_GRAINED),
      ].sort()
    );
  });

  it('every tool appears in exactly one fine-grained schema', () => {
    const grouped = Object.values(FINE_GRAINED).flat();
    expect([...grouped].sort()).toEqual([...READ_TOOLS, ...WRITE_TOOLS].sort());
  });

  it('fine-grained schemas match their tools and nothing else', () => {
    const allTools = [...READ_TOOLS, ...WRITE_TOOLS];
    for (const [schema, tools] of Object.entries(FINE_GRAINED)) {
      for (const tool of allTools) {
        expect(matches(schema, toolRequest(tool)), `${schema} / ${tool}`).toBe(
          tools.includes(tool)
        );
      }
      expect(matches(schema, rpcRequest('initialize')), schema).toBe(false);
      expect(matches(schema, rpcRequest('tools/list')), schema).toBe(false);
      expect(
        matches(schema, mcpRequest(DOMAIN, '/sse', mcpToolCall(tools[0] ?? ''))),
        `${schema} on wrong path`
      ).toBe(false);
    }
  });

  it('read-all leaves out the code executor, which can also change resources', () => {
    expect(matches('cloudflare-mcp-read-all', toolRequest('execute'))).toBe(false);
    expect(matches('cloudflare-mcp-write-all', toolRequest('execute'))).toBe(true);
    expect(matches('cloudflare-mcp-execute-code', toolRequest('execute'))).toBe(true);
  });

  it('schemas reject the query parameter that swaps the tool set for one tool per API method', () => {
    const withCodeMode = (value: string, parsedBody: unknown) => ({
      ...mcpRequest(DOMAIN, PATH, parsedBody),
      queryParams: { codemode: value },
    });
    for (const value of ['false', 'true']) {
      expect(matches('cloudflare-mcp-read-all', withCodeMode(value, mcpToolCall('docs')))).toBe(
        false
      );
      expect(matches('cloudflare-mcp-read-d1', withCodeMode(value, mcpToolCall('d1_studio')))).toBe(
        false
      );
      expect(matches('cloudflare-mcp-session', withCodeMode(value, mcpRpc('tools/list')))).toBe(
        false
      );
    }
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches(
        'cloudflare-mcp-read-all',
        makeRequest({ domain: DOMAIN, method: 'POST', path: PATH })
      )
    ).toBe(false);
    expect(
      matches('cloudflare-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
