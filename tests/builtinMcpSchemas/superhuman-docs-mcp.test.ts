import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'docs.superhuman.com';
const PATH = '/apis/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'search',
  'url_convert',
  'whoami',
  'tool_guide',
  'notifications_list',
  'document_outline',
  'page_describe',
  'content_read',
  'control_read',
  'table_rows_read',
  'table_columns_read',
  'database_table_columns_read',
  'database_table_rows_read',
  'name_match',
  'schema_explain',
];

const WRITE_TOOLS = [
  'formula_execute',
  'notifications_mark_read',
  'document_create',
  'document_manage',
  'page_create',
  'page_update',
  'content_modify',
  'content_duplicate',
  'content_image_upload',
  'document_suggest_changes',
  'control_manage',
  'control_delete',
  'allow_locked_page_edits',
  'document_delete',
  'page_delete',
  'table_create',
  'table_rows_manage',
  'table_columns_manage',
  'table_view_manage',
  'table_delete',
  'table_rows_delete',
  'table_columns_delete',
  'table_view_delete',
  'database_create',
  'database_table_create',
  'database_table_rename',
  'database_table_connect',
  'database_table_columns_manage',
  'database_table_rows_manage',
  'database_view_manage',
  'database_delete',
  'database_table_delete',
  'database_view_delete',
  'database_table_columns_delete',
  'database_table_rows_delete',
  'comment_add',
  'comment_resolve',
  'comment_delete',
];

const FINE_GRAINED: Record<string, string[]> = {
  'superhuman-docs-mcp-read-workspace': ['search', 'url_convert', 'whoami', 'tool_guide'],
  'superhuman-docs-mcp-read-notifications': ['notifications_list'],
  'superhuman-docs-mcp-write-notifications': ['notifications_mark_read'],
  'superhuman-docs-mcp-read-docs': [
    'document_outline',
    'page_describe',
    'content_read',
    'control_read',
    'name_match',
    'schema_explain',
  ],
  'superhuman-docs-mcp-write-docs': [
    'document_create',
    'document_manage',
    'page_create',
    'page_update',
    'content_modify',
    'content_duplicate',
    'content_image_upload',
    'document_suggest_changes',
    'control_manage',
    'control_delete',
    'allow_locked_page_edits',
  ],
  'superhuman-docs-mcp-delete-docs': ['document_delete', 'page_delete'],
  'superhuman-docs-mcp-read-tables': ['table_rows_read', 'table_columns_read'],
  'superhuman-docs-mcp-write-tables': [
    'table_create',
    'table_rows_manage',
    'table_columns_manage',
    'table_view_manage',
  ],
  'superhuman-docs-mcp-delete-tables': [
    'table_delete',
    'table_rows_delete',
    'table_columns_delete',
    'table_view_delete',
  ],
  'superhuman-docs-mcp-read-databases': ['database_table_columns_read', 'database_table_rows_read'],
  'superhuman-docs-mcp-write-databases': [
    'database_create',
    'database_table_create',
    'database_table_rename',
    'database_table_connect',
    'database_table_columns_manage',
    'database_table_rows_manage',
    'database_view_manage',
  ],
  'superhuman-docs-mcp-delete-databases': [
    'database_delete',
    'database_table_delete',
    'database_view_delete',
    'database_table_columns_delete',
    'database_table_rows_delete',
  ],
  'superhuman-docs-mcp-write-comments': ['comment_add', 'comment_resolve'],
  'superhuman-docs-mcp-delete-comments': ['comment_delete'],
  'superhuman-docs-mcp-run-formulas': ['formula_execute'],
};

describe('builtin schemas: superhuman-docs-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('superhuman-docs-mcp-api', makeRequest({ domain: DOMAIN }))).toBe(true);
    expect(matches('superhuman-docs-mcp-api', makeRequest({ domain: 'coda.io' }))).toBe(false);
    expect(matches('superhuman-docs-mcp-api', makeRequest({ domain: 'help.superhuman.com' }))).toBe(
      false
    );
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('superhuman-docs-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('superhuman-docs-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('superhuman-docs-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('superhuman-docs-mcp-session', toolRequest('search'))).toBe(false);
    expect(matches('superhuman-docs-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('superhuman-docs-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('superhuman-docs-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('superhuman-docs-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('superhuman-docs-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('superhuman-docs-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('superhuman-docs-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('superhuman-docs-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('superhuman-docs-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('superhuman-docs-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'superhuman-docs-mcp-api',
        'superhuman-docs-mcp-session',
        'superhuman-docs-mcp-read-all',
        'superhuman-docs-mcp-write-all',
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
        matches(schema, mcpRequest(DOMAIN, '/apis/v1/docs', mcpToolCall(tools[0] ?? ''))),
        `${schema} on wrong path`
      ).toBe(false);
    }
  });

  it('schemas accept the per-document endpoint that the server redirects document calls to', () => {
    const documentPath = '/apis/mcp/docs/AbC123xyz';
    expect(
      matches(
        'superhuman-docs-mcp-read-docs',
        mcpRequest(DOMAIN, documentPath, mcpToolCall('content_read'))
      )
    ).toBe(true);
    expect(
      matches(
        'superhuman-docs-mcp-delete-docs',
        mcpRequest(DOMAIN, `${documentPath}/`, mcpToolCall('document_delete'))
      )
    ).toBe(true);
    expect(
      matches('superhuman-docs-mcp-session', mcpRequest(DOMAIN, documentPath, mcpRpc('tools/list')))
    ).toBe(true);
    expect(
      matches(
        'superhuman-docs-mcp-read-all',
        mcpRequest(DOMAIN, documentPath, mcpToolCall('content_read'))
      )
    ).toBe(true);
    expect(
      matches(
        'superhuman-docs-mcp-write-all',
        mcpRequest(DOMAIN, documentPath, mcpToolCall('page_update'))
      )
    ).toBe(true);
    for (const path of [`${documentPath}/pages`, '/apis/mcp/docs/*', '/apis/mcp/docs/a%2Fb']) {
      expect(
        matches(
          'superhuman-docs-mcp-read-docs',
          mcpRequest(DOMAIN, path, mcpToolCall('content_read'))
        ),
        path
      ).toBe(false);
    }
    expect(
      matches(
        'superhuman-docs-mcp-read-docs',
        mcpRequest(DOMAIN, '/apis/mcp/docs', mcpToolCall('content_read'))
      )
    ).toBe(false);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches(
        'superhuman-docs-mcp-read-all',
        makeRequest({ domain: DOMAIN, method: 'POST', path: PATH })
      )
    ).toBe(false);
    expect(
      matches(
        'superhuman-docs-mcp-session',
        makeRequest({ domain: DOMAIN, method: 'POST', path: PATH })
      )
    ).toBe(false);
  });
});
