import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.monday.com';
const PATH = '/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'search',
  'get_user_context',
  'get_board_info',
  'get_board_items_page',
  'get_column_type_info',
  'get_board_activity',
  'get_activity_logs',
  'list_users_and_teams',
  'workspace_info',
  'list_workspaces',
  'read_docs',
  'all_api_read',
  'get_graphql_schema',
  'get_type_details',
  'all_widgets_schema',
  'get_form',
  'list_automations',
  'get_automation_runs',
  'get_automation_statistics',
  'invoke_process_planner',
  'invoke_workflow_reader',
  'validate_workflow',
  'get_run_once_trigger_entities',
  'get_workflow_run_once_status',
  'get_sprint_summary',
  'get_sprints_metadata',
  'get_monday_dev_sprints_boards',
  'board_insights',
  'get_updates',
  'get_meetings_content',
  'explore_meetings',
  'search_meetings_content',
  'list_action_items',
  'get_assets',
  'list_agents_in_account',
  'agent_catalog',
  'vibe_get',
  'vibe_list',
  'vibe_ask',
  'get_action',
  'list_actions',
  'get_monday_knowledge',
  'discover_public_brains',
  'get_public_brain_files_index',
  'get_public_brain_file',
  'show-table',
  'show-table-preview',
  'show-chart',
  'show-assign',
  'show-battery',
  'show-monday',
  'onboard_to_monday',
  'list_upcoming_meetings',
  'get_notetaker_settings',
];

const WRITE_TOOLS = [
  'submit_bug_or_feature_request',
  'create_item',
  'create_items',
  'create_board',
  'create_column',
  'update_column',
  'create_group',
  'create_update',
  'create_updates',
  'create_doc',
  'update_doc',
  'all_monday_api',
  'all_api_write',
  'create_widget',
  'create_dashboard',
  'create_form',
  'update_form',
  'form_questions_editor',
  'create_form_submission',
  'create_workspace',
  'update_workspace',
  'create_folder',
  'update_folder',
  'move_object',
  'change_item_column_values',
  'update_items',
  'manage_automations',
  'create_automation',
  'create_workflow',
  'invoke_workflow_updater',
  'manage_workflow_permissions',
  'delete_workflow',
  'run_workflow_once',
  'stop_workflow_run_once',
  'create_notification',
  'get_asset_upload_url',
  'finalize_asset_upload',
  'create_view',
  'update_view',
  'create_view_table',
  'update_view_table',
  'manage_agent',
  'manage_agent_triggers',
  'manage_agent_skills',
  'manage_agent_tools',
  'create_agent',
  'manage_agent_knowledge',
  'connect_external_agent',
  'vibe_create',
  'vibe_update',
  'vibe_publication',
  'vibe_delete',
  'vibe_rename',
  'vibe_duplicate',
  'vibe_collaborators',
  'execute_code',
  'create_action',
  'update_action',
  'delete_action',
  'run_action',
  'delete_view',
  'check-integration-connection-status',
  'show_connect_integration',
  'invite_users',
  'manage_agent_jobs',
  'get_workflow_editor_link',
  'vibe_edit_code',
  'record_meeting',
  'skip_meeting',
  'update_notetaker_settings',
];

const FINE_GRAINED: Record<string, string[]> = {
  'monday-mcp-read-boards': [
    'search',
    'get_board_info',
    'get_board_items_page',
    'get_column_type_info',
    'board_insights',
    'get_updates',
    'get_assets',
  ],
  'monday-mcp-write-boards': [
    'create_board',
    'create_column',
    'update_column',
    'create_group',
    'create_view',
    'update_view',
    'create_view_table',
    'update_view_table',
    'delete_view',
  ],
  'monday-mcp-write-items': [
    'create_item',
    'create_items',
    'create_update',
    'create_updates',
    'change_item_column_values',
    'update_items',
    'get_asset_upload_url',
    'finalize_asset_upload',
  ],
  'monday-mcp-read-workspaces': [
    'get_user_context',
    'list_users_and_teams',
    'workspace_info',
    'list_workspaces',
  ],
  'monday-mcp-write-workspaces': [
    'create_workspace',
    'update_workspace',
    'create_folder',
    'update_folder',
    'move_object',
  ],
  'monday-mcp-read-activity': ['get_board_activity', 'get_activity_logs'],
  'monday-mcp-read-docs': ['read_docs'],
  'monday-mcp-write-docs': ['create_doc', 'update_doc'],
  'monday-mcp-read-dashboards': ['all_widgets_schema'],
  'monday-mcp-write-dashboards': ['create_widget', 'create_dashboard'],
  'monday-mcp-read-forms': ['get_form'],
  'monday-mcp-write-forms': [
    'create_form',
    'update_form',
    'form_questions_editor',
    'create_form_submission',
  ],
  'monday-mcp-read-automations': [
    'list_automations',
    'get_automation_runs',
    'get_automation_statistics',
    'invoke_process_planner',
    'invoke_workflow_reader',
    'validate_workflow',
    'get_run_once_trigger_entities',
    'get_workflow_run_once_status',
  ],
  'monday-mcp-write-automations': [
    'manage_automations',
    'create_automation',
    'create_workflow',
    'invoke_workflow_updater',
    'manage_workflow_permissions',
    'delete_workflow',
    'run_workflow_once',
    'stop_workflow_run_once',
    'get_workflow_editor_link',
  ],
  'monday-mcp-read-sprints': [
    'get_sprint_summary',
    'get_sprints_metadata',
    'get_monday_dev_sprints_boards',
  ],
  'monday-mcp-read-meetings': [
    'get_meetings_content',
    'explore_meetings',
    'search_meetings_content',
    'list_action_items',
    'list_upcoming_meetings',
    'get_notetaker_settings',
  ],
  'monday-mcp-write-meetings': ['record_meeting', 'skip_meeting', 'update_notetaker_settings'],
  'monday-mcp-read-agents': ['list_agents_in_account', 'agent_catalog'],
  'monday-mcp-write-agents': [
    'manage_agent',
    'manage_agent_triggers',
    'manage_agent_skills',
    'manage_agent_tools',
    'create_agent',
    'manage_agent_knowledge',
    'connect_external_agent',
    'manage_agent_jobs',
  ],
  'monday-mcp-read-vibe-apps': ['vibe_get', 'vibe_list', 'vibe_ask'],
  'monday-mcp-write-vibe-apps': [
    'vibe_create',
    'vibe_update',
    'vibe_publication',
    'vibe_rename',
    'vibe_duplicate',
    'vibe_collaborators',
    'vibe_edit_code',
  ],
  'monday-mcp-delete-vibe-apps': ['vibe_delete'],
  'monday-mcp-read-api': ['all_api_read', 'get_graphql_schema', 'get_type_details'],
  'monday-mcp-write-api': ['all_monday_api', 'all_api_write'],
  'monday-mcp-read-code-actions': ['get_action', 'list_actions'],
  'monday-mcp-execute-code': [
    'execute_code',
    'create_action',
    'update_action',
    'delete_action',
    'run_action',
  ],
  'monday-mcp-send-notifications': ['create_notification'],
  'monday-mcp-invite-users': ['invite_users'],
  'monday-mcp-write-integrations': [
    'check-integration-connection-status',
    'show_connect_integration',
  ],
  'monday-mcp-read-knowledge': [
    'get_monday_knowledge',
    'discover_public_brains',
    'get_public_brain_files_index',
    'get_public_brain_file',
    'onboard_to_monday',
  ],
  'monday-mcp-show-views': [
    'show-table',
    'show-table-preview',
    'show-chart',
    'show-assign',
    'show-battery',
    'show-monday',
  ],
  'monday-mcp-send-feedback': ['submit_bug_or_feature_request'],
};

describe('builtin schemas: monday-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('monday-mcp-api', makeRequest({ domain: 'mcp.monday.com' }))).toBe(true);
    expect(matches('monday-mcp-api', makeRequest({ domain: 'api.monday.com' }))).toBe(false);
    expect(matches('monday-mcp-api', makeRequest({ domain: 'monday.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('monday-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('monday-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('monday-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('monday-mcp-session', toolRequest('search'))).toBe(false);
    expect(matches('monday-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('monday-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('monday-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('monday-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('monday-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('monday-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('monday-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('monday-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('monday-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('monday-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'monday-mcp-api',
        'monday-mcp-session',
        'monday-mcp-read-all',
        'monday-mcp-write-all',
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
      matches('monday-mcp-read-boards', mcpRequest(DOMAIN, '/mcp/', mcpToolCall('search')))
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('monday-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('monday-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
