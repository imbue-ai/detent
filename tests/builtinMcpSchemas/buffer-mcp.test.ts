import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.buffer.com';
const PATH = '/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'get_account',
  'list_channels',
  'get_channel',
  'list_posts',
  'get_post',
  'list_ideas',
  'list_idea_groups',
  'list_assets',
  'get_aggregated_post_metrics',
  'list_post_templates',
  'get_post_template',
  'list_tags',
  'get_tag',
];

const WRITE_TOOLS = [
  'create_idea',
  'upload_asset',
  'create_post',
  'edit_post',
  'delete_post',
  'create_post_template',
  'update_post_template',
  'delete_post_template',
  'create_tag',
  'update_tag',
  'delete_tag',
];

const FINE_GRAINED: Record<string, string[]> = {
  'buffer-mcp-read-account': ['get_account'],
  'buffer-mcp-read-channels': ['list_channels', 'get_channel'],
  'buffer-mcp-read-posts': ['list_posts', 'get_post', 'get_aggregated_post_metrics'],
  'buffer-mcp-write-posts': ['create_post', 'edit_post'],
  'buffer-mcp-delete-posts': ['delete_post'],
  'buffer-mcp-read-ideas': ['list_ideas', 'list_idea_groups'],
  'buffer-mcp-write-ideas': ['create_idea'],
  'buffer-mcp-read-media': ['list_assets'],
  'buffer-mcp-write-media': ['upload_asset'],
  'buffer-mcp-read-post-templates': ['list_post_templates', 'get_post_template'],
  'buffer-mcp-write-post-templates': ['create_post_template', 'update_post_template'],
  'buffer-mcp-delete-post-templates': ['delete_post_template'],
  'buffer-mcp-read-tags': ['list_tags', 'get_tag'],
  'buffer-mcp-write-tags': ['create_tag', 'update_tag'],
  'buffer-mcp-delete-tags': ['delete_tag'],
};

describe('builtin schemas: buffer-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('buffer-mcp-api', makeRequest({ domain: 'mcp.buffer.com' }))).toBe(true);
    expect(matches('buffer-mcp-api', makeRequest({ domain: 'api.buffer.com' }))).toBe(false);
    expect(matches('buffer-mcp-api', makeRequest({ domain: 'buffer.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('buffer-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('buffer-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('buffer-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('buffer-mcp-session', toolRequest('get_account'))).toBe(false);
    expect(matches('buffer-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('buffer-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('buffer-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('buffer-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('buffer-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('buffer-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('buffer-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('buffer-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('buffer-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('buffer-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'buffer-mcp-api',
        'buffer-mcp-session',
        'buffer-mcp-read-all',
        'buffer-mcp-write-all',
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

  it('permission schemas accept the path with a trailing slash', () => {
    expect(
      matches('buffer-mcp-read-account', mcpRequest(DOMAIN, '/mcp/', mcpToolCall('get_account')))
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('buffer-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('buffer-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
