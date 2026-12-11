import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.zapier.com';
const PATH = '/api/v1/connect';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'discover_zapier_actions',
  'inspect_zapier_actions',
  'execute_zapier_read_action',
  'list_zapier_connections',
  'list_zapier_skills',
  'get_zapier_skill',
  'list_workflows',
  'get_workflow',
  'list_workflow_runs',
  'check_workflow_run',
  'get_run_output',
  'list_workflow_versions',
  'get_workflow_version',
  'list_workflow_drafts',
  'get_workflow_draft',
  'get_trigger_run',
  'search_triggers',
  'get_trigger_fields',
  'get_trigger_field_choices',
  'get_configuration_url',
];

const WRITE_TOOLS = [
  'enable_zapier_action',
  'disable_zapier_action',
  'execute_zapier_write_action',
  'manage_zapier_connections',
  'send_feedback',
  'auto_provision_mcp',
  'create_zapier_skill',
  'update_zapier_skill',
  'delete_zapier_skill',
  'write_code_action',
  'create_workflow',
  'import_zap_to_workflow',
  'update_workflow',
  'delete_workflow',
  'enable_workflow',
  'disable_workflow',
  'run_workflow',
  'create_workflow_draft',
  'update_workflow_draft',
  'run_workflow_draft',
  'discard_workflow_draft',
  'publish_workflow_draft',
];

const FINE_GRAINED: Record<string, string[]> = {
  'zapier-mcp-read-actions': [
    'discover_zapier_actions',
    'inspect_zapier_actions',
    'list_zapier_connections',
    'get_configuration_url',
  ],
  'zapier-mcp-write-actions': [
    'enable_zapier_action',
    'disable_zapier_action',
    'manage_zapier_connections',
    'auto_provision_mcp',
    'write_code_action',
  ],
  'zapier-mcp-execute-read-actions': ['execute_zapier_read_action'],
  'zapier-mcp-execute-write-actions': ['execute_zapier_write_action'],
  'zapier-mcp-read-skills': ['list_zapier_skills', 'get_zapier_skill'],
  'zapier-mcp-write-skills': ['create_zapier_skill', 'update_zapier_skill'],
  'zapier-mcp-delete-skills': ['delete_zapier_skill'],
  'zapier-mcp-read-workflows': [
    'list_workflows',
    'get_workflow',
    'list_workflow_runs',
    'check_workflow_run',
    'get_run_output',
    'list_workflow_versions',
    'get_workflow_version',
    'list_workflow_drafts',
    'get_workflow_draft',
    'get_trigger_run',
    'search_triggers',
    'get_trigger_fields',
    'get_trigger_field_choices',
  ],
  'zapier-mcp-write-workflows': [
    'create_workflow',
    'import_zap_to_workflow',
    'update_workflow',
    'enable_workflow',
    'disable_workflow',
    'create_workflow_draft',
    'update_workflow_draft',
    'discard_workflow_draft',
    'publish_workflow_draft',
  ],
  'zapier-mcp-run-workflows': ['run_workflow', 'run_workflow_draft'],
  'zapier-mcp-delete-workflows': ['delete_workflow'],
  'zapier-mcp-send-feedback': ['send_feedback'],
};

describe('builtin schemas: zapier-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('zapier-mcp-api', makeRequest({ domain: 'mcp.zapier.com' }))).toBe(true);
    expect(matches('zapier-mcp-api', makeRequest({ domain: 'api.zapier.com' }))).toBe(false);
    expect(matches('zapier-mcp-api', makeRequest({ domain: 'zapier.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('zapier-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('zapier-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('zapier-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('zapier-mcp-session', toolRequest('discover_zapier_actions'))).toBe(false);
    expect(matches('zapier-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('zapier-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('zapier-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('zapier-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('zapier-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('zapier-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('zapier-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('zapier-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('zapier-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('zapier-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'zapier-mcp-api',
        'zapier-mcp-session',
        'zapier-mcp-read-all',
        'zapier-mcp-write-all',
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
      matches(
        'zapier-mcp-read-actions',
        mcpRequest(DOMAIN, '/api/v1/connect/', mcpToolCall('discover_zapier_actions'))
      )
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('zapier-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('zapier-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
