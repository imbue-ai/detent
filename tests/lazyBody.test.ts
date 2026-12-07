import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Config } from '../src/config.js';
import { lazilyDecomposeRequest } from '../src/decomposedRequest.js';
import { RequestSchema, SchemaRegistry } from '../src/schemas/requestSchema.js';

function jsonPost(body: unknown): Request {
  return new Request('https://api.example.com/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('RequestSchema.inspectedBodyFields', () => {
  it('reports nothing for schemas that only look at other fields', () => {
    const schema = new RequestSchema('example', {
      properties: {
        domain: { const: 'api.example.com' },
        method: { enum: ['GET', 'POST'] },
        headers: { type: 'object', additionalProperties: { type: 'string' } },
      },
      required: ['domain', 'method'],
    });
    expect(schema.inspectedBodyFields).toEqual({ body: false, parsedBody: false });
  });

  it('reports the body fields listed in properties', () => {
    const rawBody = new RequestSchema('raw', { properties: { body: { pattern: 'abc' } } });
    expect(rawBody.inspectedBodyFields).toEqual({ body: true, parsedBody: false });

    const parsedBody = new RequestSchema('parsed', {
      properties: { parsedBody: { type: 'object' } },
    });
    expect(parsedBody.inspectedBodyFields).toEqual({ body: false, parsedBody: true });
  });

  it('reports the body fields listed in required', () => {
    const schema = new RequestSchema('example', { required: ['parsedBody'] });
    expect(schema.inspectedBodyFields).toEqual({ body: false, parsedBody: true });
  });

  it('looks into combinators and conditionals', () => {
    const schema = new RequestSchema('example', {
      anyOf: [
        { properties: { method: { const: 'GET' } } },
        { not: { properties: { body: { pattern: 'delete' } } } },
      ],
      if: { properties: { method: { const: 'POST' } } },
      then: { properties: { parsedBody: { type: 'object' } } },
    });
    expect(schema.inspectedBodyFields).toEqual({ body: true, parsedBody: true });
  });

  it('follows references to other schemas', () => {
    const registry = new SchemaRegistry({
      'inspects-body': { properties: { parsedBody: { type: 'object' } } },
      'ignores-body': { properties: { method: { const: 'POST' } } },
      'refers-to-inspecting': { allOf: [{ $ref: '#/$defs/inspects-body' }] },
      'refers-to-ignoring': { allOf: [{ $ref: '#/$defs/ignores-body' }] },
      'refers-to-subschema': { properties: { domain: { $ref: '#/$defs/inspects-body' } } },
    });
    expect(registry.get('refers-to-inspecting')!.inspectedBodyFields).toEqual({
      body: false,
      parsedBody: true,
    });
    expect(registry.get('refers-to-ignoring')!.inspectedBodyFields).toEqual({
      body: false,
      parsedBody: false,
    });
    // The referenced schema is applied to the domain, not to the request.
    expect(registry.get('refers-to-subschema')!.inspectedBodyFields).toEqual({
      body: false,
      parsedBody: false,
    });
  });

  it('terminates on recursive references', () => {
    const schema = new RequestSchema('example', {
      anyOf: [{ $ref: '#' }, { properties: { body: { const: 'x' } } }],
    });
    expect(schema.inspectedBodyFields).toEqual({ body: true, parsedBody: false });
  });

  it('assumes that keywords covering the whole request inspect everything', () => {
    for (const rawSchema of [
      { properties: { method: { const: 'GET' } }, additionalProperties: false },
      { patternProperties: { '[bB]ody': { type: 'string' } } },
      { propertyNames: { not: { const: 'parsedBody' } } },
      { minProperties: 9 },
      { allOf: [{ $ref: 'https://example.com/other-schema' }] },
    ]) {
      const schema = new RequestSchema('example', rawSchema);
      expect(schema.inspectedBodyFields).toEqual({ body: true, parsedBody: true });
    }
  });
});

describe('lazilyDecomposeRequest', () => {
  it('does not read the body unless a body field is asked for', async () => {
    const request = jsonPost({ name: 'alice' });
    const cloneSpy = vi.spyOn(request, 'clone');

    const decomposedRequest = await lazilyDecomposeRequest(request)({
      body: false,
      parsedBody: false,
    });

    expect(cloneSpy).not.toHaveBeenCalled();
    expect(decomposedRequest.body).toBeUndefined();
    expect(Object.hasOwn(decomposedRequest, 'parsedBody')).toBe(false);
    expect(decomposedRequest.method).toBe('POST');
  });

  it('populates only the fields that are asked for', async () => {
    const decomposedRequestWith = lazilyDecomposeRequest(jsonPost({ name: 'alice' }));

    const withBody = await decomposedRequestWith({ body: true, parsedBody: false });
    expect(withBody.body).toBe('{"name":"alice"}');
    expect(Object.hasOwn(withBody, 'parsedBody')).toBe(false);

    const withParsedBody = await decomposedRequestWith({ body: false, parsedBody: true });
    expect(withParsedBody.body).toBeUndefined();
    expect(withParsedBody.parsedBody).toEqual({ name: 'alice' });
  });

  it('reads the body at most once', async () => {
    const request = jsonPost({ name: 'alice' });
    const cloneSpy = vi.spyOn(request, 'clone');
    const decomposedRequestWith = lazilyDecomposeRequest(request);

    await decomposedRequestWith({ body: true, parsedBody: false });
    await decomposedRequestWith({ body: true, parsedBody: true });
    await decomposedRequestWith({ body: false, parsedBody: true });

    expect(cloneSpy).toHaveBeenCalledTimes(1);
  });

  it('does not read a non-JSON body when only the parsed body is asked for', async () => {
    const request = new Request('https://api.example.com/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: new Uint8Array([0, 255, 1, 254]),
    });
    const cloneSpy = vi.spyOn(request, 'clone');

    const decomposedRequest = await lazilyDecomposeRequest(request)({
      body: false,
      parsedBody: true,
    });

    expect(cloneSpy).not.toHaveBeenCalled();
    expect(Object.hasOwn(decomposedRequest, 'parsedBody')).toBe(false);
  });
});

describe('Config.check and the request body', () => {
  let temporaryDirectory: string;

  beforeEach(() => {
    temporaryDirectory = join(
      tmpdir(),
      `detent-lazy-body-${String(Date.now())}-${Math.random().toString(36).slice(2)}`
    );
    mkdirSync(temporaryDirectory, { recursive: true });
  });

  afterEach(() => {
    rmSync(temporaryDirectory, { recursive: true, force: true });
  });

  function createConfig(rules: readonly object[]): Config {
    const configPath = join(temporaryDirectory, 'config.json');
    writeFileSync(
      configPath,
      JSON.stringify({
        schemas: {
          'example-api': { properties: { domain: { const: 'api.example.com' } } },
          'other-api': { properties: { domain: { const: 'api.other.com' } } },
          'any-post': { properties: { method: { const: 'POST' } } },
          'any-get': { properties: { method: { const: 'GET' } } },
          'named-alice': {
            properties: {
              parsedBody: {
                type: 'object',
                properties: { name: { const: 'alice' } },
                required: ['name'],
              },
            },
            required: ['parsedBody'],
          },
        },
        rules,
      })
    );
    return new Config(configPath, true);
  }

  it('does not read the body when the evaluated schemas do not inspect it', async () => {
    const config = createConfig([
      { 'other-api': ['named-alice'] },
      { 'example-api': ['any-post', 'named-alice'] },
    ]);
    const request = jsonPost({ name: 'bob' });
    const cloneSpy = vi.spyOn(request, 'clone');

    expect(await config.check(request)).toBe(true);
    expect(cloneSpy).not.toHaveBeenCalled();
  });

  it('reads the body once a schema that inspects it is evaluated', async () => {
    const config = createConfig([{ 'example-api': ['any-get', 'named-alice'] }]);

    const allowedRequest = jsonPost({ name: 'alice' });
    const cloneSpy = vi.spyOn(allowedRequest, 'clone');
    expect(await config.check(allowedRequest)).toBe(true);
    expect(cloneSpy).toHaveBeenCalledTimes(1);

    expect(await config.check(jsonPost({ name: 'bob' }))).toBe(false);
  });

  it('supports scopes that inspect the body', async () => {
    const config = createConfig([{ 'named-alice': ['any-get'] }, { 'example-api': ['any-post'] }]);

    expect(await config.check(jsonPost({ name: 'alice' }))).toBe(false);
    expect(await config.check(jsonPost({ name: 'bob' }))).toBe(true);
  });

  it('leaves the body of the checked request unread', async () => {
    const config = createConfig([{ 'example-api': ['named-alice'] }]);
    const request = jsonPost({ name: 'alice' });

    expect(await config.check(request)).toBe(true);
    expect(await request.json()).toEqual({ name: 'alice' });
  });
});
