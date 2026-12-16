import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'api.fireflies.ai';
const PATH = '/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'fireflies_get_transcript',
  'fireflies_get_summary',
  'fireflies_get_transcripts',
  'fireflies_get_active_meetings',
  'fireflies_get_user',
  'fireflies_get_usergroups',
  'fireflies_get_user_contacts',
  'fireflies_list_channels',
  'fireflies_get_channel',
  'fireflies_get_analytics',
  'fireflies_get_rule_executions',
  'fireflies_get_soundbites',
  'fireflies_search',
  'fireflies_fetch',
  'fireflies_get_transcript_parts',
  'fireflies_open_app',
  'fireflies_show_meeting',
  'fred_session_search',
  'fred_session_events',
  'fred_session_gather',
  'fred_session_attachments',
];

const WRITE_TOOLS = [
  'fireflies_share_meeting',
  'fireflies_revoke_meeting_access',
  'fireflies_move_meeting',
  'fireflies_update_meeting_privacy',
  'fireflies_create_soundbite',
  'fireflies_update_meeting_title',
  'fireflies_create_upload_url',
  'fireflies_confirm_upload',
  'fireflies_create_meeting_from_transcript',
  'fireflies_add_transcript_part',
  'fred_session_create',
  'fred_session_interact',
  'fred_session_nest',
];

const FINE_GRAINED: Record<string, string[]> = {
  'fireflies-mcp-read-meetings': [
    'fireflies_get_transcript',
    'fireflies_get_summary',
    'fireflies_get_transcripts',
    'fireflies_get_active_meetings',
    'fireflies_search',
    'fireflies_fetch',
    'fireflies_get_transcript_parts',
    'fireflies_open_app',
    'fireflies_show_meeting',
  ],
  'fireflies-mcp-write-meetings': [
    'fireflies_move_meeting',
    'fireflies_update_meeting_privacy',
    'fireflies_update_meeting_title',
  ],
  'fireflies-mcp-share-meetings': ['fireflies_share_meeting', 'fireflies_revoke_meeting_access'],
  'fireflies-mcp-upload-recordings': [
    'fireflies_create_upload_url',
    'fireflies_confirm_upload',
    'fireflies_create_meeting_from_transcript',
    'fireflies_add_transcript_part',
  ],
  'fireflies-mcp-read-soundbites': ['fireflies_get_soundbites'],
  'fireflies-mcp-write-soundbites': ['fireflies_create_soundbite'],
  'fireflies-mcp-read-channels': ['fireflies_list_channels', 'fireflies_get_channel'],
  'fireflies-mcp-read-team': [
    'fireflies_get_user',
    'fireflies_get_usergroups',
    'fireflies_get_user_contacts',
  ],
  'fireflies-mcp-read-analytics': ['fireflies_get_analytics', 'fireflies_get_rule_executions'],
  'fireflies-mcp-read-fred-sessions': [
    'fred_session_search',
    'fred_session_events',
    'fred_session_gather',
    'fred_session_attachments',
  ],
  'fireflies-mcp-write-fred-sessions': [
    'fred_session_create',
    'fred_session_interact',
    'fred_session_nest',
  ],
};

describe('builtin schemas: fireflies-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('fireflies-mcp-api', makeRequest({ domain: 'api.fireflies.ai' }))).toBe(true);
    expect(matches('fireflies-mcp-api', makeRequest({ domain: 'app.fireflies.ai' }))).toBe(false);
    expect(matches('fireflies-mcp-api', makeRequest({ domain: 'fireflies.ai' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('fireflies-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('fireflies-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('fireflies-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('fireflies-mcp-session', toolRequest('fireflies_get_transcript'))).toBe(false);
    expect(matches('fireflies-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('fireflies-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('fireflies-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('fireflies-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('fireflies-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('fireflies-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('fireflies-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('fireflies-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('fireflies-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('fireflies-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'fireflies-mcp-api',
        'fireflies-mcp-session',
        'fireflies-mcp-read-all',
        'fireflies-mcp-write-all',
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
        'fireflies-mcp-read-meetings',
        mcpRequest(DOMAIN, '/mcp/', mcpToolCall('fireflies_get_transcript'))
      )
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('fireflies-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('fireflies-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
