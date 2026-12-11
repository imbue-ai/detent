/**
 * Schemas for an MCP server that has no built-in ones, built from the names of
 * its tools and shaped like the built-in MCP schemas.
 */

import { decomposeUrl } from '../decomposedRequest.js';

export class McpEndpointError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'McpEndpointError';
  }
}

export interface McpServerDescription {
  /** Prefix of the schema names, e.g. `my-mcp` for `my-mcp-read-all`. */
  readonly serviceName: string;
  /** The URL that the server's JSON-RPC messages are POSTed to. */
  readonly endpoint: string;
  /** Names of the tools that change nothing. */
  readonly readOnlyTools: readonly string[];
  /** Names of all the other tools. */
  readonly otherTools: readonly string[];
}

// The messages every MCP client needs, whatever tools it may call.
const SESSION_METHODS = [
  'initialize',
  'notifications/initialized',
  'notifications/cancelled',
  'ping',
  'tools/list',
  'prompts/list',
  'prompts/get',
  'resources/list',
  'resources/read',
  'resources/templates/list',
  'resources/subscribe',
  'resources/unsubscribe',
  'completion/complete',
  'logging/setLevel',
] as const;

const SESSION_BODY = {
  type: 'object',
  properties: { method: { enum: SESSION_METHODS } },
  required: ['method'],
};

function buildToolCallBody(toolNames: readonly string[]): Record<string, unknown> {
  return {
    type: 'object',
    properties: {
      method: { const: 'tools/call' },
      params: {
        type: 'object',
        properties: { name: { enum: toolNames } },
        required: ['name'],
      },
    },
    required: ['method', 'params'],
  };
}

// Some servers redirect a call to a path beneath their endpoint
// (`<endpoint>/docs/<id>`), so those paths match too. Their segments are plain
// names, which a server cannot resolve to another path (`..`, an encoded
// slash). An endpoint at the root has the whole host beneath it, so it only
// matches itself.
function buildEndpointPathPattern(endpointPath: string): string {
  const path = endpointPath.replace(/\/+$/, '');
  if (path === '') {
    return '^/?$';
  }
  return `^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/[A-Za-z0-9_-]+)*/?$`;
}

function parseEndpoint(endpoint: string): URL {
  const url = URL.canParse(endpoint) ? new URL(endpoint) : undefined;
  if (url?.protocol !== 'https:' && url?.protocol !== 'http:') {
    throw new McpEndpointError(`The MCP endpoint is not an HTTP(S) URL: ${endpoint}`);
  }
  // A query can change what a tool does (a `read_only` switch), and a request
  // can repeat a parameter, so a schema cannot hold a request to the same query.
  if (url.search !== '') {
    throw new McpEndpointError(
      `Cannot build schemas for an MCP endpoint with query parameters: ${endpoint}`
    );
  }
  return url;
}

/**
 * Four schemas, named after the service: `-api` (requests to the endpoint, for
 * use as a rule key), `-session` (the MCP session messages), `-read-all` (the
 * read-only tools) and `-write-all` (the other tools). The last two include
 * the session messages.
 */
export function buildMcpSchemas({
  serviceName,
  endpoint,
  readOnlyTools,
  otherTools,
}: McpServerDescription): Record<string, Record<string, unknown>> {
  const url = parseEndpoint(endpoint);
  // The same values that a request to the endpoint is checked with.
  const { domain, port, path: endpointPath } = decomposeUrl(url);
  const path = { type: 'string', pattern: buildEndpointPathPattern(endpointPath) };
  const buildSchema = (comment: string, parsedBody: object): Record<string, unknown> => ({
    $comment: comment,
    properties: { method: { const: 'POST' }, path, queryParams: { const: {} }, parsedBody },
    required: ['method', 'path', 'parsedBody'],
  });
  // An empty `enum` is not a valid schema, so a group without tools is left
  // with the session messages only.
  const buildToolsSchema = (
    comment: string,
    toolNames: readonly string[]
  ): Record<string, unknown> =>
    buildSchema(comment, {
      type: 'object',
      anyOf: [SESSION_BODY, ...(toolNames.length > 0 ? [buildToolCallBody(toolNames)] : [])],
    });

  // A copy, so that the result shares nothing with the tool names it was given
  // or with later results.
  return structuredClone({
    // A host can hold several MCP servers, on other ports or paths, so the
    // port and the path are part of what identifies this one.
    [`${serviceName}-api`]: {
      $comment: `Identifies requests to the ${serviceName} MCP server (${url.origin}${endpointPath}).`,
      properties: { domain: { const: domain }, port: { const: port }, path },
      required: ['domain', 'port', 'path'],
    },
    [`${serviceName}-session`]: buildSchema(
      'Open and maintain an MCP session: initialize, list tools/prompts/resources, ping, and ' +
        'send notifications. Required for any MCP client to function.',
      SESSION_BODY
    ),
    [`${serviceName}-read-all`]: buildToolsSchema(
      'Run any read-only tool of this MCP server, plus the MCP session handshake.',
      readOnlyTools
    ),
    [`${serviceName}-write-all`]: buildToolsSchema(
      'Run any tool of this MCP server that is not read-only, plus the MCP session handshake.',
      otherTools
    ),
  });
}
