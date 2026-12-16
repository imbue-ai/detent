import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'api.typeform.com';
const PATH = '/mcp';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const READ_TOOLS = [
  'accounts-list_accounts',
  'accounts-public_get_domain_status',
  'accounts-public_list_domains',
  'automations-public_get_authorized_email_domains',
  'automations-public_get_automation',
  'automations-public_get_email_notification',
  'automations-public_list_automations',
  'automations-public_list_referenceable_fields',
  'brandkit-list_brand_kits',
  'contacts-public_get_contact',
  'contacts-public_get_contacts_database_properties',
  'contacts-public_get_form_property_compatibility',
  'contacts-public_get_form_property_mappings',
  'contacts-public_list_contacts',
  'contacts-public_list_contacts_database_properties',
  'contacts-public_list_contacts_lists',
  'contacts-public_list_form_property_mappings',
  'forms-public_get_capabilities',
  'forms-public_get_form',
  'forms-public_list_forms',
  'forms-public_open_library',
  'forms-public_preview_form',
  'automations-public_get_trigger',
  'insights-public_list_responses',
  'insights-public_aggregate',
  'insights-public_discover',
  'insights-public_list',
  'insights-public_timeseries',
  'insights-public_toplist',
  'pages-public_get_block_catalog',
  'pages-public_get_draft',
  'pages-public_get_metadata_catalog',
  'pages-public_get_page',
  'pages-public_get_settings_catalog',
  'pages-public_list_page_domain_routes',
  'pages-public_list_pages',
  'responses-public_list_responses',
  'studies-list_sessions',
  'studies-list_studies',
  'themes-get_page_theme',
  'themes-get_theme',
  'themes-list_page_themes',
  'themes-public_list_themes',
  'workspaces-list_workspaces',
];

const WRITE_TOOLS = [
  'forms-public_validate_patch',
  'forms-public_open_panel',
  'automations-public_add_delay_step',
  'automations-public_add_email_step',
  'automations-public_add_integration_step',
  'automations-public_add_webhook_step',
  'automations-public_update_delay_step',
  'automations-public_update_email_step',
  'automations-public_update_webhook_step',
  'accounts-public_create_domain',
  'accounts-public_create_domain_setup_link',
  'accounts-public_delete_domain',
  'accounts-public_revalidate_domain',
  'automations-public_add_step',
  'automations-public_create_automation',
  'automations-public_patch_trigger',
  'automations-public_pause_automation',
  'automations-public_publish_automation',
  'automations-public_remove_steps',
  'automations-public_reorder_step',
  'automations-public_update_step',
  'contacts-public_bulk_create_contacts_lists',
  'contacts-public_bulk_create_custom_contacts_database_properties',
  'contacts-public_bulk_upsert_contacts',
  'contacts-public_create_contact',
  'contacts-public_create_custom_contacts_database_property',
  'contacts-public_create_form_property_mappings',
  'contacts-public_delete_contact',
  'contacts-public_delete_contacts_database_properties',
  'contacts-public_delete_contacts_database_property',
  'contacts-public_delete_contacts_list',
  'contacts-public_delete_form_property_mappings',
  'contacts-public_enable_standard_contacts_database_properties',
  'contacts-public_import_form_responses_by_mapping',
  'contacts-public_update_contact',
  'contacts-public_update_contacts_list',
  'contacts-public_update_custom_contacts_database_property',
  'contacts-public_update_form_property_mappings',
  'forms-public_create_form',
  'forms-public_delete_form',
  'forms-public_duplicate_form',
  'forms-public_patch_form',
  'forms-public_publish_form',
  'forms-public_update_form_metadata',
  'pages-public_add_block',
  'pages-public_create_page',
  'pages-public_create_page_domain_route',
  'pages-public_disconnect_page_domain_route',
  'pages-public_publish_variant',
  'pages-public_remove_block',
  'pages-public_set_metadata',
  'pages-public_set_settings',
  'pages-public_set_theme',
  'pages-public_soft_delete_page',
  'pages-public_update_block',
  'pages-public_update_page_domain_route',
  'submit_feedback',
  'themes-create_page_theme',
  'themes-create_theme',
  'themes-update_page_theme',
  'themes-update_theme',
];

const FINE_GRAINED: Record<string, string[]> = {
  'typeform-mcp-read-account': [
    'accounts-list_accounts',
    'brandkit-list_brand_kits',
    'workspaces-list_workspaces',
  ],
  'typeform-mcp-read-domains': [
    'accounts-public_get_domain_status',
    'accounts-public_list_domains',
    'pages-public_list_page_domain_routes',
  ],
  'typeform-mcp-write-domains': [
    'accounts-public_create_domain',
    'accounts-public_create_domain_setup_link',
    'accounts-public_revalidate_domain',
    'pages-public_create_page_domain_route',
    'pages-public_disconnect_page_domain_route',
    'pages-public_update_page_domain_route',
  ],
  'typeform-mcp-delete-domains': ['accounts-public_delete_domain'],
  'typeform-mcp-read-forms': [
    'forms-public_get_capabilities',
    'forms-public_get_form',
    'forms-public_list_forms',
    'forms-public_open_library',
    'forms-public_preview_form',
  ],
  'typeform-mcp-write-forms': [
    'forms-public_create_form',
    'forms-public_duplicate_form',
    'forms-public_patch_form',
    'forms-public_update_form_metadata',
    'forms-public_validate_patch',
    'forms-public_open_panel',
  ],
  'typeform-mcp-publish-forms': ['forms-public_publish_form'],
  'typeform-mcp-delete-forms': ['forms-public_delete_form'],
  'typeform-mcp-read-responses': [
    'insights-public_aggregate',
    'insights-public_discover',
    'insights-public_list',
    'insights-public_timeseries',
    'insights-public_toplist',
    'responses-public_list_responses',
    'insights-public_list_responses',
  ],
  'typeform-mcp-read-automations': [
    'automations-public_get_authorized_email_domains',
    'automations-public_get_automation',
    'automations-public_get_email_notification',
    'automations-public_list_automations',
    'automations-public_list_referenceable_fields',
    'automations-public_get_trigger',
  ],
  'typeform-mcp-write-automations': [
    'automations-public_add_delay_step',
    'automations-public_add_email_step',
    'automations-public_add_integration_step',
    'automations-public_add_webhook_step',
    'automations-public_update_delay_step',
    'automations-public_update_email_step',
    'automations-public_update_webhook_step',
    'automations-public_add_step',
    'automations-public_create_automation',
    'automations-public_patch_trigger',
    'automations-public_pause_automation',
    'automations-public_publish_automation',
    'automations-public_remove_steps',
    'automations-public_reorder_step',
    'automations-public_update_step',
  ],
  'typeform-mcp-read-contacts': [
    'contacts-public_get_contact',
    'contacts-public_get_contacts_database_properties',
    'contacts-public_get_form_property_compatibility',
    'contacts-public_get_form_property_mappings',
    'contacts-public_list_contacts',
    'contacts-public_list_contacts_database_properties',
    'contacts-public_list_contacts_lists',
    'contacts-public_list_form_property_mappings',
  ],
  'typeform-mcp-write-contacts': [
    'contacts-public_bulk_create_contacts_lists',
    'contacts-public_bulk_create_custom_contacts_database_properties',
    'contacts-public_bulk_upsert_contacts',
    'contacts-public_create_contact',
    'contacts-public_create_custom_contacts_database_property',
    'contacts-public_create_form_property_mappings',
    'contacts-public_enable_standard_contacts_database_properties',
    'contacts-public_import_form_responses_by_mapping',
    'contacts-public_update_contact',
    'contacts-public_update_contacts_list',
    'contacts-public_update_custom_contacts_database_property',
    'contacts-public_update_form_property_mappings',
  ],
  'typeform-mcp-delete-contacts': [
    'contacts-public_delete_contact',
    'contacts-public_delete_contacts_database_properties',
    'contacts-public_delete_contacts_database_property',
    'contacts-public_delete_contacts_list',
    'contacts-public_delete_form_property_mappings',
  ],
  'typeform-mcp-read-pages': [
    'pages-public_get_block_catalog',
    'pages-public_get_draft',
    'pages-public_get_metadata_catalog',
    'pages-public_get_page',
    'pages-public_get_settings_catalog',
    'pages-public_list_pages',
  ],
  'typeform-mcp-write-pages': [
    'pages-public_add_block',
    'pages-public_create_page',
    'pages-public_remove_block',
    'pages-public_set_metadata',
    'pages-public_set_settings',
    'pages-public_set_theme',
    'pages-public_update_block',
  ],
  'typeform-mcp-publish-pages': ['pages-public_publish_variant'],
  'typeform-mcp-delete-pages': ['pages-public_soft_delete_page'],
  'typeform-mcp-read-studies': ['studies-list_sessions', 'studies-list_studies'],
  'typeform-mcp-read-themes': [
    'themes-get_page_theme',
    'themes-get_theme',
    'themes-list_page_themes',
    'themes-public_list_themes',
  ],
  'typeform-mcp-write-themes': [
    'themes-create_page_theme',
    'themes-create_theme',
    'themes-update_page_theme',
    'themes-update_theme',
  ],
  'typeform-mcp-send-feedback': ['submit_feedback'],
};

describe('builtin schemas: typeform-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(matches('typeform-mcp-api', makeRequest({ domain: 'api.typeform.com' }))).toBe(true);
    expect(matches('typeform-mcp-api', makeRequest({ domain: 'api.eu.typeform.com' }))).toBe(true);
    expect(matches('typeform-mcp-api', makeRequest({ domain: 'api.typeform.eu' }))).toBe(true);
    expect(matches('typeform-mcp-api', makeRequest({ domain: 'admin.typeform.com' }))).toBe(false);
    expect(matches('typeform-mcp-api', makeRequest({ domain: 'www.typeform.com' }))).toBe(false);
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('typeform-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('typeform-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('typeform-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('typeform-mcp-session', toolRequest('accounts-list_accounts'))).toBe(false);
    expect(matches('typeform-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all and write-all partition the tools', () => {
    for (const tool of READ_TOOLS) {
      expect(matches('typeform-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('typeform-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of WRITE_TOOLS) {
      expect(matches('typeform-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('typeform-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('typeform-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('typeform-mcp-write-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('typeform-mcp-read-all', toolRequest('unknown_tool'))).toBe(false);
    expect(matches('typeform-mcp-write-all', toolRequest('unknown_tool'))).toBe(false);
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('typeform-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'typeform-mcp-api',
        'typeform-mcp-session',
        'typeform-mcp-read-all',
        'typeform-mcp-write-all',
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
        'typeform-mcp-read-account',
        mcpRequest(DOMAIN, '/mcp/', mcpToolCall('accounts-list_accounts'))
      )
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches('typeform-mcp-read-all', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
    expect(
      matches('typeform-mcp-session', makeRequest({ domain: DOMAIN, method: 'POST', path: PATH }))
    ).toBe(false);
  });
});
