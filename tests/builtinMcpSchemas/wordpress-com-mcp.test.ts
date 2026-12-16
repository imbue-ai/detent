import { describe, it, expect } from 'vitest';
import { getAllBuiltinSchemas } from '../../src/schemas/requestSchema.js';
import { matches, mcpRequest, mcpRpc, mcpToolCall, makeRequest } from './helpers.js';

const DOMAIN = 'public-api.wordpress.com';
const PATH = '/wpcom/v2/mcp/v1';
const toolRequest = (name: string) => mcpRequest(DOMAIN, PATH, mcpToolCall(name));
// The server's operations ("abilities") all run through the `execute` tool.
const abilityRequest = (ability: string) =>
  mcpRequest(DOMAIN, PATH, mcpToolCall('execute', { name: ability, input: {} }));
const rpcRequest = (method: string) => mcpRequest(DOMAIN, PATH, mcpRpc(method));

const DISCOVERY_TOOLS = ['search', 'describe', 'docs'];

// The abilities the server marks as read-only, under the fine-grained schema that allows each.
const READ_ABILITIES: Record<string, string[]> = {
  'wordpress-com-mcp-read-content': [
    'wpcom-mcp/categories-get',
    'wpcom-mcp/categories-list',
    'wpcom-mcp/comments-get',
    'wpcom-mcp/comments-list',
    'wpcom-mcp/content-search',
    'wpcom-mcp/media-get',
    'wpcom-mcp/media-list',
    'wpcom-mcp/pages-get',
    'wpcom-mcp/pages-list',
    'wpcom-mcp/posts-get',
    'wpcom-mcp/posts-list',
    'wpcom-mcp/site-posts-search',
    'wpcom-mcp/tags-get',
    'wpcom-mcp/tags-list',
    'wpcom/content-items-get',
    'wpcom/content-items-list',
    'wpcom/content-terms-get',
    'wpcom/content-terms-list',
    'wpcom/content-types-get',
    'wpcom/content-types-list',
    'wpcom/page-sections-list',
    'wpcom/post-sections-list',
  ],
  'wordpress-com-mcp-read-design': [
    'wpcom/blocks-allowed',
    'wpcom/get-themes',
    'wpcom/global-styles-get',
    'wpcom/global-styles-variations',
    'wpcom/menu-items-get',
    'wpcom/menu-items-list',
    'wpcom/menu-locations-list',
    'wpcom/menus-get',
    'wpcom/menus-list',
    'wpcom/navigation-get',
    'wpcom/navigation-list',
    'wpcom/patterns-get',
    'wpcom/patterns-list',
    'wpcom/sidebars-list',
    'wpcom/synced-patterns-get',
    'wpcom/synced-patterns-list',
    'wpcom/template-parts-get',
    'wpcom/template-parts-list',
    'wpcom/templates-get',
    'wpcom/templates-list',
    'wpcom/templates-lookup',
    'wpcom/theme-active',
    'wpcom/theme-presets',
    'wpcom/theme-styles',
    'wpcom/themes-list',
    'wpcom/widgets-list',
  ],
  'wordpress-com-mcp-read-sites': [
    'wpcom/performance-get',
    'wpcom/rendered-page-get',
    'wpcom/scheduled-tasks-list',
    'wpcom/site-preview-links-list',
    'wpcom/site-redirect-get',
    'wpcom/site-reset-get',
    'wpcom/site-screenshot-link',
    'wpcom/site-settings',
    'wpcom/user-sites',
    'wpcom/get-knowledge',
    'wpcom/knowledge-types-get',
    'wpcom/knowledge-types-list',
  ],
  'wordpress-com-mcp-read-plugins': [
    'wpcom/plugin-list',
    'wpcom/plugin-search',
    'wpcom/plugin-update-schedule-logs-list',
    'wpcom/plugin-update-schedules-list',
  ],
  'wordpress-com-mcp-read-users': ['wpcom/user-list', 'wpcom/user-pending-invites'],
  'wordpress-com-mcp-read-hosting': [
    'wpcom/code-deployment-run-logs-list',
    'wpcom/code-deployment-runs-list',
    'wpcom/code-deployments-list',
    'wpcom/hosting-cron-jobs-list',
    'wpcom/hosting-data-center-get',
    'wpcom/hosting-edge-cache-get',
    'wpcom/hosting-firewall-get',
    'wpcom/hosting-php-version-get',
    'wpcom/hosting-sftp-ssh-get',
    'wpcom/hosting-wp-version-get',
    'wpcom/site-logs-list',
    'wpcom/site-metrics-get',
    'wpcom/staging-site-list',
    'wpcom/staging-site-production-get',
    'wpcom/staging-site-sync-get',
  ],
  'wordpress-com-mcp-read-jetpack': [
    'wpcom/jetpack-account-protection-status',
    'wpcom/jetpack-backup',
    'wpcom/jetpack-connection-status',
    'wpcom/jetpack-monitor-status',
    'wpcom/jetpack-scan-status',
  ],
  'wordpress-com-mcp-read-stats': [
    'wpcom/jetpack-stats-ads',
    'wpcom/jetpack-stats-author',
    'wpcom/jetpack-stats-download-history',
    'wpcom/jetpack-stats-email-detail',
    'wpcom/jetpack-stats-emails',
    'wpcom/jetpack-stats-followers',
    'wpcom/jetpack-stats-insights',
    'wpcom/jetpack-stats-overview',
    'wpcom/jetpack-stats-post-detail',
    'wpcom/jetpack-stats-post-views',
    'wpcom/jetpack-stats-store-breakdown',
    'wpcom/jetpack-stats-store-performance',
    'wpcom/jetpack-stats-subscribers',
    'wpcom/jetpack-stats-top-content',
    'wpcom/jetpack-stats-video',
    'wpcom/jetpack-stats-visits',
    'wpcom/site-activity-log',
  ],
  'wordpress-com-mcp-read-marketing': [
    'wpcom/blaze-campaign-draft',
    'wpcom/blaze-campaigns-list',
    'wpcom/jetpack-newsletter-read',
    'wpcom/newsletter-subscribers-import-status',
    'wpcom/payment-plans-list',
    'wpcom/wordads-get',
  ],
  'wordpress-com-mcp-read-imports': [
    'wpcom/content-import-status',
    'wpcom/site-export-get',
    'wpcom/site-migration-status',
    'wpcom/static-site-import-status',
  ],
  'wordpress-com-mcp-read-domains': [
    'wpcom/domain-contact-get',
    'wpcom/domain-details',
    'wpcom/domain-dns-public-check',
    'wpcom/domain-dns-records',
    'wpcom/domain-email-forwarding-list',
    'wpcom/domain-forwarding-list',
    'wpcom/domain-get-nameservers',
    'wpcom/domain-glue-records-list',
    'wpcom/domain-mail-service-records',
    'wpcom/domain-purchase',
    'wpcom/domain-security-get',
    'wpcom/domain-transfer-get',
    'wpcom/domain-transfer-in-check',
    'wpcom/domain-transfer-in-readiness',
    'wpcom/domain-transfer-in-status',
    'wpcom/mailboxes-add-url',
    'wpcom/mailboxes-list',
    'wpcom/user-domains',
  ],
  'wordpress-com-mcp-read-account': [
    'wpcom/account-settings-get',
    'wpcom/account-ssh-keys-list',
    'wpcom/connected-apps-list',
    'wpcom/user-achievements',
    'wpcom/user-connections',
    'wpcom/user-notifications',
    'wpcom/user-notifications-inbox',
    'wpcom/user-profile',
    'wpcom/user-push-devices',
    'wpcom/user-security',
  ],
  'wordpress-com-mcp-read-reader': [
    'wpcom/reader-feed-search',
    'wpcom/reader-follows-list',
    'wpcom/reader-posts-list',
  ],
  'wordpress-com-mcp-read-billing': [
    'wpcom/checkout-url',
    'wpcom/get-account-currency',
    'wpcom/jetpack-plans-list',
    'wpcom/plans-list',
    'wpcom/tax-details-get',
    'wpcom/user-billing-history',
    'wpcom/user-payment-methods',
    'wpcom/user-subscriptions-read',
  ],
};

// The other abilities the server knows.
const WRITE_ABILITIES: Record<string, string[]> = {
  'wordpress-com-mcp-write-content': [
    'wpcom-mcp/categories-create',
    'wpcom-mcp/categories-update',
    'wpcom-mcp/comments-create',
    'wpcom-mcp/comments-update',
    'wpcom-mcp/media-update',
    'wpcom-mcp/pages-create',
    'wpcom-mcp/pages-update',
    'wpcom-mcp/posts-create',
    'wpcom-mcp/posts-update',
    'wpcom-mcp/tags-create',
    'wpcom-mcp/tags-update',
    'wpcom/content-items-bulk-update',
    'wpcom/content-items-create',
    'wpcom/content-items-update',
    'wpcom/content-terms-create',
    'wpcom/content-terms-update',
    'wpcom/manage-revisions',
    'wpcom/media-create',
    'wpcom/media-generate',
    'wpcom/media-upload',
    'wpcom/page-sections-insert',
    'wpcom/page-sections-move',
    'wpcom/page-sections-remove',
    'wpcom/page-sections-replace',
    'wpcom/post-sections-insert',
    'wpcom/post-sections-move',
    'wpcom/post-sections-remove',
    'wpcom/post-sections-replace',
  ],
  'wordpress-com-mcp-delete-content': [
    'wpcom-mcp/categories-delete',
    'wpcom-mcp/comments-delete',
    'wpcom-mcp/media-delete',
    'wpcom-mcp/pages-delete',
    'wpcom-mcp/posts-delete',
    'wpcom-mcp/tags-delete',
    'wpcom/content-items-delete',
    'wpcom/content-terms-delete',
  ],
  'wordpress-com-mcp-write-design': [
    'wpcom/global-styles-update',
    'wpcom/menu-items-create',
    'wpcom/menu-items-delete',
    'wpcom/menu-items-update',
    'wpcom/menus-create',
    'wpcom/menus-delete',
    'wpcom/menus-update',
    'wpcom/navigation-create',
    'wpcom/navigation-delete',
    'wpcom/navigation-update',
    'wpcom/switch-theme',
    'wpcom/synced-patterns-create',
    'wpcom/synced-patterns-delete',
    'wpcom/synced-patterns-update',
    'wpcom/template-parts-create',
    'wpcom/template-parts-delete',
    'wpcom/template-parts-update',
    'wpcom/templates-create',
    'wpcom/templates-delete',
    'wpcom/templates-update',
    'wpcom/theme-upload',
    'wpcom/theme-upload-request',
    'wpcom/widgets-create',
    'wpcom/widgets-delete',
    'wpcom/widgets-update',
  ],
  'wordpress-com-mcp-write-sites': [
    'wpcom-mcp/create-simple-blog',
    'wpcom-mcp/create-site',
    'wpcom/manage-site',
    'wpcom/performance-report-run',
    'wpcom/scheduled-tasks-delete',
    'wpcom/site-address-update',
    'wpcom/site-owner-transfer-start',
    'wpcom/site-preview-links-create',
    'wpcom/site-preview-links-delete',
    'wpcom/site-redirect-update',
    'wpcom/site-settings-update',
  ],
  'wordpress-com-mcp-delete-sites': ['wpcom/site-delete', 'wpcom/site-reset'],
  'wordpress-com-mcp-write-plugins': [
    'wpcom/plugin-activate',
    'wpcom/plugin-deactivate',
    'wpcom/plugin-install',
    'wpcom/plugin-uninstall',
    'wpcom/plugin-update',
    'wpcom/plugin-update-schedule-create',
    'wpcom/plugin-update-schedule-delete',
    'wpcom/plugin-update-schedule-update',
    'wpcom/plugin-upload',
    'wpcom/plugin-upload-request',
  ],
  'wordpress-com-mcp-write-users': [
    'wpcom/user-cancel-invite',
    'wpcom/user-change-role',
    'wpcom/user-invite',
    'wpcom/user-remove-access',
    'wpcom/user-resend-invite',
  ],
  'wordpress-com-mcp-write-hosting': [
    'wpcom/code-deployment-delete',
    'wpcom/code-deployment-runs-create',
    'wpcom/code-deployments-create',
    'wpcom/database-password-reset',
    'wpcom/hosting-cron-jobs-delete',
    'wpcom/hosting-edge-cache-update',
    'wpcom/hosting-firewall-update',
    'wpcom/hosting-php-version-update',
    'wpcom/hosting-sftp-user-create',
    'wpcom/hosting-ssh-access-update',
    'wpcom/hosting-wp-version-update',
    'wpcom/staging-site-create',
    'wpcom/staging-site-delete',
    'wpcom/staging-site-sync-create',
  ],
  'wordpress-com-mcp-write-jetpack': [
    'wpcom/jetpack-account-protection',
    'wpcom/jetpack-connection',
    'wpcom/jetpack-monitor',
    'wpcom/jetpack-scan',
  ],
  'wordpress-com-mcp-write-marketing': [
    'wpcom/blaze-campaign-stop',
    'wpcom/jetpack-newsletter-write',
    'wpcom/newsletter-subscribers-add',
    'wpcom/newsletter-subscribers-remove',
    'wpcom/payment-plans-delete',
    'wpcom/payment-plans-update',
    'wpcom/social-connections-create',
    'wpcom/wordads-enable',
  ],
  'wordpress-com-mcp-write-imports': [
    'wpcom/content-import-start',
    'wpcom/content-import-upload-request',
    'wpcom/site-export-create',
    'wpcom/site-migration-configure',
    'wpcom/site-migration-run',
    'wpcom/static-site-import',
  ],
  'wordpress-com-mcp-write-domains': [
    'wpcom/attach-domain-to-site',
    'wpcom/detach-domain-from-site',
    'wpcom/domain-auth-code-send',
    'wpcom/domain-contact-update',
    'wpcom/domain-dnssec-update',
    'wpcom/domain-email-forwarding-create',
    'wpcom/domain-email-forwarding-delete',
    'wpcom/domain-forwarding-delete',
    'wpcom/domain-forwarding-save',
    'wpcom/domain-glue-records-create',
    'wpcom/domain-glue-records-delete',
    'wpcom/domain-glue-records-update',
    'wpcom/domain-privacy-update',
    'wpcom/domain-provision-ssl',
    'wpcom/domain-restore-default-dns-records',
    'wpcom/domain-set-mail-service',
    'wpcom/domain-transfer-lock-update',
    'wpcom/domain-update-dns-records',
    'wpcom/domain-update-nameservers',
    'wpcom/mailboxes-delete',
    'wpcom/set-primary-domain',
  ],
  'wordpress-com-mcp-write-account': [
    'wpcom/connected-apps-delete',
    'wpcom/notifications-mark-read',
    'wpcom/notifications-mark-unread',
    'wpcom/notifications-update',
    'wpcom/privacy-preferences-update',
    'wpcom/profile-update',
  ],
  'wordpress-com-mcp-write-reader': [
    'wpcom/reader-follows-create',
    'wpcom/reader-follows-delete',
    'wpcom/reader-follows-update',
    'wpcom/reader-post-comment-create',
    'wpcom/reader-post-like-update',
    'wpcom/reader-post-reblog-create',
    'wpcom/reader-post-saved-update',
  ],
  'wordpress-com-mcp-write-billing': [
    'wpcom/change-account-currency',
    'wpcom/move-plan-to-site',
    'wpcom/tax-details-save',
    'wpcom/user-subscriptions',
  ],
  'wordpress-com-mcp-send-feedback': ['wpcom-mcp/send-feedback', 'wpcom-mcp/support-query'],
};

const FINE_GRAINED = { ...READ_ABILITIES, ...WRITE_ABILITIES };
const ALL_READ = Object.values(READ_ABILITIES).flat();
const ALL_WRITE = Object.values(WRITE_ABILITIES).flat();

// Some clients get one tool per ability instead of `execute`, named after the ability.
const abilityToolName = (ability: string) => ability.replace('/', '-');
const abilityToolRequest = (ability: string) => toolRequest(abilityToolName(ability));
const REMOTE_DISCOVERY_TOOLS = ['search_remote_abilities', 'describe_remote_abilities'];
const REMOTE_EXECUTE_TOOLS = ['execute_remote_read_ability', 'execute_remote_ability'];

describe('builtin schemas: wordpress-com-mcp', () => {
  it('scope matches the MCP host only', () => {
    expect(
      matches('wordpress-com-mcp-api', makeRequest({ domain: 'public-api.wordpress.com' }))
    ).toBe(true);
    expect(matches('wordpress-com-mcp-api', makeRequest({ domain: 'wordpress.com' }))).toBe(false);
    expect(matches('wordpress-com-mcp-api', makeRequest({ domain: 'mcp.wordpress.com' }))).toBe(
      false
    );
  });

  it('session matches the handshake but not tool calls', () => {
    expect(matches('wordpress-com-mcp-session', rpcRequest('initialize'))).toBe(true);
    expect(matches('wordpress-com-mcp-session', rpcRequest('tools/list'))).toBe(true);
    expect(matches('wordpress-com-mcp-session', rpcRequest('ping'))).toBe(true);
    expect(matches('wordpress-com-mcp-session', toolRequest('search'))).toBe(false);
    expect(matches('wordpress-com-mcp-session', abilityRequest('wpcom/user-sites'))).toBe(false);
    expect(matches('wordpress-com-mcp-session', rpcRequest('tools/call'))).toBe(false);
  });

  it('read-all allows looking abilities up, write-all does not', () => {
    for (const tool of DISCOVERY_TOOLS) {
      expect(matches('wordpress-com-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-read-abilities', toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
    expect(matches('wordpress-com-mcp-read-abilities', abilityRequest('wpcom/user-sites'))).toBe(
      false
    );
    expect(matches('wordpress-com-mcp-read-abilities', rpcRequest('initialize'))).toBe(false);
  });

  it('read-all and write-all partition the abilities', () => {
    for (const ability of ALL_READ) {
      expect(matches('wordpress-com-mcp-read-all', abilityRequest(ability)), ability).toBe(true);
      expect(matches('wordpress-com-mcp-write-all', abilityRequest(ability)), ability).toBe(false);
    }
    for (const ability of ALL_WRITE) {
      expect(matches('wordpress-com-mcp-write-all', abilityRequest(ability)), ability).toBe(true);
      expect(matches('wordpress-com-mcp-read-all', abilityRequest(ability)), ability).toBe(false);
    }
    expect(matches('wordpress-com-mcp-read-all', rpcRequest('initialize'))).toBe(true);
    expect(matches('wordpress-com-mcp-write-all', rpcRequest('initialize'))).toBe(true);
  });

  it('read-all and write-all partition the per-ability tools the same way', () => {
    for (const ability of ALL_READ) {
      const request = abilityToolRequest(ability);
      expect(matches('wordpress-com-mcp-read-all', request), ability).toBe(true);
      expect(matches('wordpress-com-mcp-write-all', request), ability).toBe(false);
    }
    for (const ability of ALL_WRITE) {
      const request = abilityToolRequest(ability);
      expect(matches('wordpress-com-mcp-write-all', request), ability).toBe(true);
      expect(matches('wordpress-com-mcp-read-all', request), ability).toBe(false);
    }
    for (const tool of ['search', 'describe', 'docs', ...REMOTE_DISCOVERY_TOOLS]) {
      expect(matches('wordpress-com-mcp-read-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-read-abilities', toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-write-all', toolRequest(tool)), tool).toBe(false);
    }
  });

  it('a tool the schemas do not know counts as a write', () => {
    for (const tool of ['unknown_tool', 'wpcom-some-new-ability', 'WPCOM-USER-SITES']) {
      expect(matches('wordpress-com-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
  });

  it('an ability the schemas do not know counts as a write', () => {
    for (const ability of [
      'wpcom/some-new-ability',
      'remote:example/do-something',
      'WPCOM/USER-SITES',
    ]) {
      expect(matches('wordpress-com-mcp-write-all', abilityRequest(ability)), ability).toBe(true);
      expect(matches('wordpress-com-mcp-read-all', abilityRequest(ability)), ability).toBe(false);
    }
  });

  it('execute without an ability name matches nothing', () => {
    const requests = [
      toolRequest('execute'),
      mcpRequest(DOMAIN, PATH, mcpToolCall('execute', { name: 7 })),
      mcpRequest(DOMAIN, PATH, {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'execute' },
      }),
    ];
    for (const request of requests) {
      expect(matches('wordpress-com-mcp-read-all', request)).toBe(false);
      expect(matches('wordpress-com-mcp-write-all', request)).toBe(false);
      expect(matches('wordpress-com-mcp-execute-remote-abilities', request)).toBe(false);
    }
  });

  it('remote abilities have their own schema', () => {
    const schema = 'wordpress-com-mcp-execute-remote-abilities';
    expect(matches(schema, abilityRequest('remote:example/do-something'))).toBe(true);
    expect(matches(schema, abilityRequest('wpcom/user-sites'))).toBe(false);
    expect(matches(schema, abilityRequest('wpcom/remote:trick'))).toBe(false);
    expect(matches(schema, toolRequest('search'))).toBe(false);
    for (const tool of REMOTE_DISCOVERY_TOOLS) {
      expect(matches(schema, toolRequest(tool)), tool).toBe(false);
    }
    for (const tool of REMOTE_EXECUTE_TOOLS) {
      expect(matches(schema, toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-write-all', toolRequest(tool)), tool).toBe(true);
      expect(matches('wordpress-com-mcp-read-all', toolRequest(tool)), tool).toBe(false);
    }
    for (const fineGrained of Object.keys(FINE_GRAINED)) {
      expect(matches(fineGrained, abilityRequest('remote:example/do-something')), fineGrained).toBe(
        false
      );
      expect(matches(fineGrained, toolRequest('execute_remote_ability')), fineGrained).toBe(false);
    }
  });

  it('the file defines these schemas and no others', () => {
    const defined = Object.keys(getAllBuiltinSchemas()).filter((schema) =>
      schema.startsWith('wordpress-com-mcp-')
    );
    expect(defined.sort()).toEqual(
      [
        'wordpress-com-mcp-api',
        'wordpress-com-mcp-session',
        'wordpress-com-mcp-read-all',
        'wordpress-com-mcp-write-all',
        'wordpress-com-mcp-read-abilities',
        'wordpress-com-mcp-execute-remote-abilities',
        ...Object.keys(FINE_GRAINED),
      ].sort()
    );
  });

  it('every ability appears in exactly one fine-grained schema', () => {
    const grouped = [...ALL_READ, ...ALL_WRITE];
    expect(new Set(grouped).size).toBe(grouped.length);
  });

  it('fine-grained schemas match their abilities and nothing else', () => {
    const allAbilities = [...ALL_READ, ...ALL_WRITE];
    for (const [schema, abilities] of Object.entries(FINE_GRAINED)) {
      for (const ability of allAbilities) {
        expect(matches(schema, abilityRequest(ability)), `${schema} / ${ability}`).toBe(
          abilities.includes(ability)
        );
        expect(matches(schema, abilityToolRequest(ability)), `${schema} / ${ability} tool`).toBe(
          abilities.includes(ability)
        );
      }
      // Each form has its own spelling of the name, which does not count in the other form.
      expect(matches(schema, toolRequest(abilities[0] ?? '')), schema).toBe(false);
      expect(matches(schema, abilityRequest(abilityToolName(abilities[0] ?? ''))), schema).toBe(
        false
      );
      expect(matches(schema, toolRequest('unknown_tool')), schema).toBe(false);
      expect(matches(schema, toolRequest('search')), schema).toBe(false);
      expect(matches(schema, rpcRequest('initialize')), schema).toBe(false);
      expect(matches(schema, rpcRequest('tools/list')), schema).toBe(false);
      expect(
        matches(schema, mcpRequest(DOMAIN, '/sse', mcpToolCall('execute', { name: abilities[0] }))),
        `${schema} on wrong path`
      ).toBe(false);
    }
  });

  it('permission schemas accept the path with a trailing slash', () => {
    expect(
      matches(
        'wordpress-com-mcp-read-sites',
        mcpRequest(DOMAIN, `${PATH}/`, mcpToolCall('execute', { name: 'wpcom/user-sites' }))
      )
    ).toBe(true);
  });

  it('schemas reject requests without a parsed JSON body', () => {
    expect(
      matches(
        'wordpress-com-mcp-read-all',
        makeRequest({ domain: DOMAIN, method: 'POST', path: PATH })
      )
    ).toBe(false);
    expect(
      matches(
        'wordpress-com-mcp-session',
        makeRequest({ domain: DOMAIN, method: 'POST', path: PATH })
      )
    ).toBe(false);
  });
});
