import { describe, it, expect } from 'vitest';
import { decomposeRequest, type DecomposedRequest } from '../src/decomposedRequest.js';
import { buildMcpSchemas, McpEndpointError } from '../src/schemas/mcpSchemas.js';
import { SchemaRegistry } from '../src/schemas/requestSchema.js';
import { mcpRpc, mcpToolCall } from './builtinMcpSchemas/helpers.js';

const ENDPOINT = 'https://mcp.example.com/mcp';
const READ_ONLY_TOOLS = ['list_items', 'get_item'];
const OTHER_TOOLS = ['delete_item'];

function buildRegistry(
  endpoint = ENDPOINT,
  readOnlyTools: readonly string[] = READ_ONLY_TOOLS,
  otherTools: readonly string[] = OTHER_TOOLS
): SchemaRegistry {
  return new SchemaRegistry(
    buildMcpSchemas({ serviceName: 'my-mcp', endpoint, readOnlyTools, otherTools })
  );
}

/** The request as Detent sees it, built the way `check` builds it from a real request. */
function post(url: string, body: unknown, method = 'POST'): Promise<DecomposedRequest> {
  return decomposeRequest(
    new Request(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  );
}

async function matches(
  schemaName: string,
  body: unknown,
  options: { readonly url?: string; readonly registry?: SchemaRegistry } = {}
): Promise<boolean> {
  const registry = options.registry ?? buildRegistry();
  return registry.get(schemaName)!.match(await post(options.url ?? ENDPOINT, body));
}

const toolsList = mcpRpc('tools/list');

describe('buildMcpSchemas', () => {
  it('names four schemas after the service', () => {
    const schemas = buildMcpSchemas({
      serviceName: 'my-mcp',
      endpoint: ENDPOINT,
      readOnlyTools: READ_ONLY_TOOLS,
      otherTools: OTHER_TOOLS,
    });

    expect(Object.keys(schemas)).toEqual([
      'my-mcp-api',
      'my-mcp-session',
      'my-mcp-read-all',
      'my-mcp-write-all',
    ]);
    expect(schemas['my-mcp-api']).toEqual({
      $comment: 'Identifies requests to the my-mcp MCP server (https://mcp.example.com/mcp).',
      properties: {
        domain: { const: 'mcp.example.com' },
        port: { const: 443 },
        path: { type: 'string', pattern: '^/mcp(/[A-Za-z0-9_-]+)*/?$' },
      },
      required: ['domain', 'port', 'path'],
    });
  });

  it.each(['not a url', 'ftp://mcp.example.com/mcp', `${ENDPOINT}?read_only=true`])(
    'refuses the endpoint %j',
    (endpoint) => {
      expect(() => buildRegistry(endpoint)).toThrow(McpEndpointError);
    }
  );

  it('shares nothing with the given tool names or with a later result', () => {
    const readOnlyTools = ['list_items'];
    const build = (): unknown =>
      buildMcpSchemas({ serviceName: 'my-mcp', endpoint: ENDPOINT, readOnlyTools, otherTools: [] });
    const objectsIn = (value: unknown): readonly object[] =>
      typeof value === 'object' && value !== null
        ? [value, ...Object.values(value).flatMap(objectsIn)]
        : [];
    const laterObjects = new Set([readOnlyTools, ...objectsIn(build())]);

    expect(objectsIn(build()).filter((object) => laterObjects.has(object))).toEqual([]);
  });

  it('lets read-all run the read-only tools and the session messages only', async () => {
    expect(await matches('my-mcp-read-all', mcpToolCall('list_items'))).toBe(true);
    expect(await matches('my-mcp-read-all', mcpToolCall('get_item'))).toBe(true);
    expect(await matches('my-mcp-read-all', toolsList)).toBe(true);
    expect(await matches('my-mcp-read-all', mcpToolCall('delete_item'))).toBe(false);
    expect(await matches('my-mcp-read-all', mcpToolCall('unknown_tool'))).toBe(false);
  });

  it('lets write-all run the other tools and the session messages only', async () => {
    expect(await matches('my-mcp-write-all', mcpToolCall('delete_item'))).toBe(true);
    expect(await matches('my-mcp-write-all', toolsList)).toBe(true);
    expect(await matches('my-mcp-write-all', mcpToolCall('list_items'))).toBe(false);
  });

  it('lets session run no tool', async () => {
    expect(await matches('my-mcp-session', toolsList)).toBe(true);
    expect(await matches('my-mcp-session', mcpToolCall('list_items'))).toBe(false);
  });

  it('leaves a group without tools with the session messages', async () => {
    const registry = buildRegistry(ENDPOINT, [], OTHER_TOOLS);
    const schemas = buildMcpSchemas({
      serviceName: 'my-mcp',
      endpoint: ENDPOINT,
      readOnlyTools: [],
      otherTools: OTHER_TOOLS,
    });

    expect(JSON.stringify(schemas)).not.toContain('"enum":[]');
    expect(await matches('my-mcp-read-all', toolsList, { registry })).toBe(true);
    expect(await matches('my-mcp-read-all', mcpToolCall('delete_item'), { registry })).toBe(false);
  });

  it('refuses a request that is not one well-formed message', async () => {
    const registry = buildRegistry();
    const matchesAny = async (request: Promise<DecomposedRequest>): Promise<boolean> => {
      const decomposedRequest = await request;
      return ['my-mcp-session', 'my-mcp-read-all', 'my-mcp-write-all'].some((name) =>
        registry.get(name)!.match(decomposedRequest)
      );
    };

    expect(await matchesAny(post(ENDPOINT, [mcpToolCall('list_items')]))).toBe(false);
    expect(await matchesAny(post(ENDPOINT, { method: 'tools/call' }))).toBe(false);
    expect(await matchesAny(post(ENDPOINT, { method: 'tools/call', params: {} }))).toBe(false);
    expect(await matchesAny(post(ENDPOINT, { method: 'tools/call', params: { name: 1 } }))).toBe(
      false
    );
    expect(await matchesAny(post(ENDPOINT, { method: 'sampling/createMessage' }))).toBe(false);
    expect(await matchesAny(post(ENDPOINT, { params: { name: 'list_items' } }))).toBe(false);
    expect(await matchesAny(post(ENDPOINT, toolsList, 'PUT'))).toBe(false);
    expect(await matchesAny(post(ENDPOINT, toolsList))).toBe(true);
  });

  it('matches the endpoint and the plain paths beneath it', async () => {
    const call = mcpToolCall('list_items');
    const matchesAt = (path: string): Promise<boolean> =>
      matches('my-mcp-read-all', call, { url: `https://mcp.example.com${path}` });

    expect(await matchesAt('/mcp/')).toBe(true);
    expect(await matchesAt('/mcp/docs/AbC_1-2')).toBe(true);
    expect(await matchesAt('/other')).toBe(false);
    expect(await matchesAt('/mcpx')).toBe(false);
    expect(await matchesAt('/mcp/../other')).toBe(false);
    expect(await matchesAt('/mcp/a%2Fb')).toBe(false);
    expect(await matchesAt('/mcp/a.b')).toBe(false);
    expect(await matchesAt('/mcp//other')).toBe(false);
    expect(await matchesAt('/mcp?read_only=false')).toBe(false);
    expect(
      await matches('my-mcp-read-all', mcpToolCall('delete_item'), { url: `${ENDPOINT}/docs/1` })
    ).toBe(false);
  });

  it('matches nothing beneath an endpoint at the root', async () => {
    const registry = buildRegistry('https://mcp.example.com/');
    const matchesAt = (url: string): Promise<boolean> =>
      matches('my-mcp-read-all', toolsList, { registry, url });

    expect(await matchesAt('https://mcp.example.com/')).toBe(true);
    expect(await matchesAt('https://mcp.example.com')).toBe(true);
    expect(await matchesAt('https://mcp.example.com/token')).toBe(false);
  });

  it('takes the endpoint path literally', async () => {
    const registry = buildRegistry('https://mcp.example.com/api.v1/mcp');
    const matchesAt = (url: string): Promise<boolean> =>
      matches('my-mcp-read-all', toolsList, { registry, url });

    expect(await matchesAt('https://mcp.example.com/api.v1/mcp')).toBe(true);
    expect(await matchesAt('https://mcp.example.com/apiXv1/mcp')).toBe(false);
  });

  it.each([
    ['port', 'http://localhost:3002/mcp'],
    ['path', 'http://localhost:3001/other/mcp'],
  ])('tells a second server on the same host apart by its %s', async (_difference, other) => {
    const endpoint = 'http://localhost:3001/mcp';
    const registry = buildRegistry(endpoint);
    const matchesAt = (url: string): Promise<boolean> =>
      matches('my-mcp-api', toolsList, { registry, url });

    expect(await matchesAt(endpoint)).toBe(true);
    expect(await matchesAt(other)).toBe(false);
  });

  it('matches an endpoint on the default port of its protocol', async () => {
    const endpoint = 'http://mcp.example.com/mcp';
    const registry = buildRegistry(endpoint);
    const matchesAt = (url: string): Promise<boolean> =>
      matches('my-mcp-api', toolsList, { registry, url });

    expect(await matchesAt(endpoint)).toBe(true);
    expect(await matchesAt('http://mcp.example.com:8080/mcp')).toBe(false);
  });
});
