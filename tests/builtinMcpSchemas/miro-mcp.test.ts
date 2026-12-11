import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.miro.com';
const PATH = '/';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'get_brand_context',
  'content_search',
  'user_who_am_i',
  'user_search_organization_users',
  'board_get_space',
  'space_list_boards',
  'space_list_children',
  'space_list',
  'content_item_list_roles',
  'table_get_latest_update_history',
  'image_get_url',
  'image_get_data',
  'comment_list_comments',
  'comment_get_attachment',
  'canvas_get_canvas_composer_skill',
  'canvas_load_format_skill',
  'canvas_read_as_svg',
  'canvas_search',
];

const WRITE_TOOLS = [
  'board_create',
  'space_create',
  'section_create',
  'section_delete',
  'section_update_metadata',
  'board_create_format',
  'board_move',
  'board_move_to_team',
  'board_update_metadata',
  'board_restore',
  'space_update_metadata',
  'board_share',
  'board_role_update',
  'space_share',
  'space_role_update',
  'image_get_upload_url',
  'image_create',
  'comment_create',
  'comment_reply',
  'comment_resolve',
  'canvas_create_from_svg',
  'canvas_get_html_upload_url',
  'canvas_update_from_svg',
  'create_boardcast',
];

const FINE_GRAINED: Record<string, string[]> = {
  'miro-mcp-read-canvas': [
    'table_get_latest_update_history',
    'canvas_get_canvas_composer_skill',
    'canvas_load_format_skill',
    'canvas_read_as_svg',
    'canvas_search',
  ],
  'miro-mcp-write-canvas': [
    'canvas_create_from_svg',
    'canvas_get_html_upload_url',
    'canvas_update_from_svg',
    'create_boardcast',
  ],
  'miro-mcp-read-boards': ['content_search', 'board_get_space'],
  'miro-mcp-write-boards': [
    'board_create',
    'board_create_format',
    'board_move',
    'board_move_to_team',
    'board_update_metadata',
    'board_restore',
  ],
  'miro-mcp-read-sharing': ['content_item_list_roles'],
  'miro-mcp-write-sharing': [
    'board_share',
    'board_role_update',
    'space_share',
    'space_role_update',
  ],
  'miro-mcp-read-spaces': ['space_list_boards', 'space_list_children', 'space_list'],
  'miro-mcp-write-spaces': [
    'space_create',
    'section_create',
    'section_delete',
    'section_update_metadata',
    'space_update_metadata',
  ],
  'miro-mcp-read-comments': ['comment_list_comments', 'comment_get_attachment'],
  'miro-mcp-write-comments': ['comment_create', 'comment_reply', 'comment_resolve'],
  'miro-mcp-read-images': ['image_get_url', 'image_get_data'],
  'miro-mcp-write-images': ['image_get_upload_url', 'image_create'],
  'miro-mcp-read-organization': [
    'get_brand_context',
    'user_who_am_i',
    'user_search_organization_users',
  ],
};

describe('builtin schemas: miro-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('miro-mcp-api', makeRequest({ domain: 'mcp.miro.com' }))).toBe(true);
    expect(matches('miro-mcp-api', makeRequest({ domain: 'api.miro.com' }))).toBe(false);
    expect(matches('miro-mcp-api', makeRequest({ domain: 'miro.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('miro-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('miro-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('miro-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('miro-mcp-session', toolRequest('get_brand_context'))).toBe(false);
    expect(matches('miro-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('miro-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('miro-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('miro-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('miro-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('miro-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('miro-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('miro-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('miro-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('miro-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'miro-mcp-api',
        'miro-mcp-session',
        'miro-mcp-read-all',
        'miro-mcp-write-all',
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

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('miro-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('miro-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
