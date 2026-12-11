import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'mcp.clickup.com';
const PATH = '/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'clickup_search',
  'clickup_get_workspace_hierarchy',
  'clickup_get_workspace_members',
  'clickup_find_member_by_name',
  'clickup_resolve_assignees',
  'clickup_get_user',
  'clickup_get_list',
  'clickup_get_folder',
  'clickup_get_custom_fields',
  'clickup_get_schema',
  'clickup_get_operators',
  'clickup_get_space',
  'clickup_get_list_location',
  'clickup_get_task',
  'clickup_filter_tasks',
  'clickup_get_task_time_in_status',
  'clickup_get_bulk_tasks_time_in_status',
  'clickup_download_task_attachment',
  'clickup_get_current_time_entry',
  'clickup_get_time_entries',
  'clickup_get_task_comments',
  'clickup_get_threaded_comments',
  'clickup_list_document_pages',
  'clickup_get_document_pages',
  'clickup_list_document_page_attachments',
  'clickup_download_document_page_attachment',
  'clickup_get_chat_channels',
  'clickup_get_chat_channel_messages',
  'clickup_get_chat_message_replies',
  'clickup_get_chat_message',
  'clickup_search_reminders',
  'clickup_get_brain_controls',
  'clickup_get_brain_response',
  'clickup_get_brain_upload',
  'clickup_search_skills',
  'clickup_get_skill',
];

const WRITE_TOOLS = [
  'clickup_create_list',
  'clickup_create_list_in_folder',
  'clickup_update_list',
  'clickup_create_folder',
  'clickup_update_folder',
  'clickup_create_space_tag',
  'clickup_create_task',
  'clickup_update_task',
  'clickup_move_task',
  'clickup_add_task_to_list',
  'clickup_remove_task_from_list',
  'clickup_add_task_dependency',
  'clickup_remove_task_dependency',
  'clickup_add_task_link',
  'clickup_remove_task_link',
  'clickup_add_tag_to_task',
  'clickup_remove_tag_from_task',
  'clickup_attach_task_file',
  'clickup_request_attachment_upload',
  'clickup_delete_task',
  'clickup_merge_tasks',
  'clickup_start_time_tracking',
  'clickup_stop_time_tracking',
  'clickup_add_time_entry',
  'clickup_create_comment',
  'clickup_create_task_comment',
  'clickup_update_comment',
  'clickup_delete_comment',
  'clickup_create_document',
  'clickup_create_document_page',
  'clickup_update_document_page',
  'clickup_send_chat_message',
  'clickup_update_chat_message',
  'clickup_react_to_chat_message',
  'clickup_delete_chat_message',
  'clickup_create_reminder',
  'clickup_update_reminder',
  'clickup_ask_brain',
  'clickup_prepare_brain_upload',
  'clickup_get_brain_upload_part',
  'clickup_complete_brain_upload',
  'clickup_cancel_brain_upload',
  'clickup_create_skill',
  'clickup_update_skill',
  'clickup_delete_skill',
  'clickup_execute_operator',
];

const FINE_GRAINED: Record<string, string[]> = {
  'clickup-mcp-search': ['clickup_search'],
  'clickup-mcp-read-workspace': [
    'clickup_get_workspace_hierarchy',
    'clickup_get_workspace_members',
    'clickup_find_member_by_name',
    'clickup_resolve_assignees',
    'clickup_get_user',
    'clickup_get_list',
    'clickup_get_folder',
    'clickup_get_custom_fields',
    'clickup_get_schema',
    'clickup_get_operators',
    'clickup_get_space',
    'clickup_get_list_location',
  ],
  'clickup-mcp-write-lists-and-folders': [
    'clickup_create_list',
    'clickup_create_list_in_folder',
    'clickup_update_list',
    'clickup_create_folder',
    'clickup_update_folder',
    'clickup_create_space_tag',
  ],
  'clickup-mcp-read-tasks': [
    'clickup_get_task',
    'clickup_filter_tasks',
    'clickup_get_task_time_in_status',
    'clickup_get_bulk_tasks_time_in_status',
    'clickup_download_task_attachment',
  ],
  'clickup-mcp-write-tasks': [
    'clickup_create_task',
    'clickup_update_task',
    'clickup_move_task',
    'clickup_add_task_to_list',
    'clickup_remove_task_from_list',
    'clickup_add_task_dependency',
    'clickup_remove_task_dependency',
    'clickup_add_task_link',
    'clickup_remove_task_link',
    'clickup_add_tag_to_task',
    'clickup_remove_tag_from_task',
    'clickup_attach_task_file',
    'clickup_request_attachment_upload',
  ],
  'clickup-mcp-delete-tasks': ['clickup_delete_task', 'clickup_merge_tasks'],
  'clickup-mcp-read-time-entries': ['clickup_get_current_time_entry', 'clickup_get_time_entries'],
  'clickup-mcp-write-time-entries': [
    'clickup_start_time_tracking',
    'clickup_stop_time_tracking',
    'clickup_add_time_entry',
  ],
  'clickup-mcp-read-comments': ['clickup_get_task_comments', 'clickup_get_threaded_comments'],
  'clickup-mcp-write-comments': [
    'clickup_create_comment',
    'clickup_create_task_comment',
    'clickup_update_comment',
  ],
  'clickup-mcp-delete-comments': ['clickup_delete_comment'],
  'clickup-mcp-read-docs': [
    'clickup_list_document_pages',
    'clickup_get_document_pages',
    'clickup_list_document_page_attachments',
    'clickup_download_document_page_attachment',
  ],
  'clickup-mcp-write-docs': [
    'clickup_create_document',
    'clickup_create_document_page',
    'clickup_update_document_page',
  ],
  'clickup-mcp-read-chat-messages': [
    'clickup_get_chat_channels',
    'clickup_get_chat_channel_messages',
    'clickup_get_chat_message_replies',
    'clickup_get_chat_message',
  ],
  'clickup-mcp-send-chat-messages': [
    'clickup_send_chat_message',
    'clickup_update_chat_message',
    'clickup_react_to_chat_message',
  ],
  'clickup-mcp-delete-chat-messages': ['clickup_delete_chat_message'],
  'clickup-mcp-read-reminders': ['clickup_search_reminders'],
  'clickup-mcp-write-reminders': ['clickup_create_reminder', 'clickup_update_reminder'],
  'clickup-mcp-read-brain': [
    'clickup_get_brain_controls',
    'clickup_get_brain_response',
    'clickup_get_brain_upload',
  ],
  'clickup-mcp-ask-brain': [
    'clickup_ask_brain',
    'clickup_prepare_brain_upload',
    'clickup_get_brain_upload_part',
    'clickup_complete_brain_upload',
    'clickup_cancel_brain_upload',
  ],
  'clickup-mcp-read-skills': ['clickup_search_skills', 'clickup_get_skill'],
  'clickup-mcp-write-skills': ['clickup_create_skill', 'clickup_update_skill'],
  'clickup-mcp-delete-skills': ['clickup_delete_skill'],
  'clickup-mcp-execute-operators': ['clickup_execute_operator'],
};

describe('builtin schemas: clickup-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('clickup-mcp-api', makeRequest({ domain: DOMAIN }))).toBe(true);
    expect(matches('clickup-mcp-api', makeRequest({ domain: 'api.clickup.com' }))).toBe(false);
    expect(matches('clickup-mcp-api', makeRequest({ domain: 'app.clickup.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('clickup-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('clickup-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('clickup-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('clickup-mcp-session', toolRequest('clickup_search'))).toBe(false);
    expect(matches('clickup-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('clickup-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('clickup-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('clickup-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('clickup-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('clickup-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('clickup-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('clickup-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('clickup-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('clickup-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'clickup-mcp-api',
        'clickup-mcp-session',
        'clickup-mcp-read-all',
        'clickup-mcp-write-all',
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
        matches(schema, mcpRequest(DOMAIN, '/v1/other', mcpToolCall(tools[0] ?? ''))),
        `${schema} on wrong path`
      ).toBe(false);
    }
  });

  it('permission schemas accept the path with a trailing slash', () => {
    expect(
      matches(
        'clickup-mcp-read-tasks',
        mcpRequest(DOMAIN, '/mcp/', mcpToolCall('clickup_get_task'))
      )
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('clickup-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('clickup-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
