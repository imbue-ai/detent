import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.jotform.com';
const PATH = '/';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'search',
  'fetch',
  'open_form_builder',
  'list_submissions',
  'export_submissions',
  'analyze_submissions',
  'get_teams',
  'get_embed_code',
  'download_app_mobile_export',
  'get_signers',
  'get_signing_status',
  'get_signing_links',
  'list_sign_submissions',
  'analyze_file',
  'extract_form_fields',
  'extract_table_data',
  'extract_text_content',
];

const WRITE_TOOLS = [
  'send_feedback',
  'upload_file',
  'create_form',
  'clone_form',
  'edit_form',
  'create_quiz',
  'create_smart_pdf_form',
  'generate_qr_code',
  'create_submission',
  'delete_submissions',
  'assign_form',
  'create_app',
  'edit_app',
  'create_sign_document',
  'edit_sign_document',
  'update_signer',
  'send_for_signature',
  'get_share_link',
  'delete_asset',
  'create_workflow',
  'edit_workflow',
  'create_ai_agent',
  'create_table',
];

const FINE_GRAINED: Record<string, string[]> = {
  'jotform-mcp-search': ['search', 'fetch'],
  'jotform-mcp-read-forms': ['open_form_builder', 'get_embed_code'],
  'jotform-mcp-write-forms': [
    'create_form',
    'clone_form',
    'edit_form',
    'create_quiz',
    'create_smart_pdf_form',
    'generate_qr_code',
    'assign_form',
  ],
  'jotform-mcp-read-submissions': ['list_submissions', 'export_submissions', 'analyze_submissions'],
  'jotform-mcp-write-submissions': ['create_submission'],
  'jotform-mcp-delete-submissions': ['delete_submissions'],
  'jotform-mcp-read-teams': ['get_teams'],
  'jotform-mcp-read-apps': ['download_app_mobile_export'],
  'jotform-mcp-write-apps': ['create_app', 'edit_app'],
  'jotform-mcp-read-sign-documents': [
    'get_signers',
    'get_signing_status',
    'get_signing_links',
    'list_sign_submissions',
  ],
  'jotform-mcp-write-sign-documents': [
    'create_sign_document',
    'edit_sign_document',
    'update_signer',
    'get_share_link',
  ],
  'jotform-mcp-send-for-signature': ['send_for_signature'],
  'jotform-mcp-write-workflows': ['create_workflow', 'edit_workflow'],
  'jotform-mcp-write-ai-agents': ['create_ai_agent'],
  'jotform-mcp-write-tables': ['create_table'],
  'jotform-mcp-delete-assets': ['delete_asset'],
  'jotform-mcp-read-files': [
    'analyze_file',
    'extract_form_fields',
    'extract_table_data',
    'extract_text_content',
  ],
  'jotform-mcp-write-files': ['upload_file'],
  'jotform-mcp-send-feedback': ['send_feedback'],
};

describe('builtin schemas: jotform-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('jotform-mcp-api', makeRequest({ domain: 'mcp.jotform.com' }))).toBe(true);
    expect(matches('jotform-mcp-api', makeRequest({ domain: 'api.jotform.com' }))).toBe(false);
    expect(matches('jotform-mcp-api', makeRequest({ domain: 'www.jotform.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('jotform-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('jotform-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('jotform-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('jotform-mcp-session', toolRequest('search'))).toBe(false);
    expect(matches('jotform-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('jotform-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('jotform-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('jotform-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('jotform-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('jotform-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('jotform-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('jotform-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('jotform-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('jotform-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'jotform-mcp-api',
        'jotform-mcp-session',
        'jotform-mcp-read-all',
        'jotform-mcp-write-all',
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
      matches('jotform-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('jotform-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
