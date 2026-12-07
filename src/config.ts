import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Validator } from '@cfworker/json-schema';
import {
  RequestSchema,
  RequestSchemaError,
  SchemaRegistry,
  builtinSchemas,
} from './schemas/requestSchema.js';
import {
  allBodyFields,
  lazilyDecomposeRequest,
  type CustomMetadata,
  type LazilyDecomposedRequest,
} from './decomposedRequest.js';
import { runHooksAll, type HookSpec } from './hooks.js';

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export interface RawRuleObjectBody {
  readonly schemas?: readonly string[];
  readonly hooks?: readonly string[];
}

export type RawRuleBody = readonly string[] | RawRuleObjectBody;

export type RawRule = Readonly<Record<string, RawRuleBody>>;

export interface RawConfig {
  readonly include?: readonly string[];
  readonly schemas: Readonly<Record<string, Record<string, unknown>>>;
  readonly rules: readonly RawRule[];
}

interface RawConfigWithOrigins {
  readonly rawConfig: RawConfig;
  // Parallel array to rawConfig.rules: the directory of the config file that
  // contributed each rule. Used to resolve relative hook paths.
  readonly ruleOriginDirectories: readonly string[];
}

const rawConfigSchema = {
  type: 'object',
  properties: {
    include: {
      type: 'array',
      items: { type: 'string' },
    },
    schemas: {
      type: 'object',
      additionalProperties: { type: 'object' },
    },
    // Backwards compatibility: "patterns" is accepted as an alias for "schemas".
    patterns: {
      type: 'object',
      additionalProperties: { type: 'object' },
    },
    rules: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: {
          oneOf: [
            // Legacy plain list of schema names.
            { type: 'array', items: { type: 'string' } },
            // Object form with schemas and/or hooks.
            {
              type: 'object',
              properties: {
                schemas: { type: 'array', items: { type: 'string' } },
                hooks: { type: 'array', items: { type: 'string' } },
              },
              additionalProperties: false,
              minProperties: 1,
            },
          ],
        },
      },
    },
  },
  additionalProperties: false,
} as const;

// Cast to bypass strictness around readonly tuples introduced by `oneOf`.
const rawConfigValidator = new Validator(
  rawConfigSchema as unknown as Record<string, unknown>,
  '2020-12',
  false
);

interface ResolvedRule {
  readonly scope: RequestSchema;
  readonly body: ResolvedRuleBody;
}

type ResolvedRuleBody =
  | { readonly kind: 'list'; readonly schemas: readonly RequestSchema[] }
  | {
      readonly kind: 'object';
      readonly schemaAny: readonly RequestSchema[];
      readonly hooks: readonly HookSpec[];
    };

export function createSchemaRegistry(
  rawConfig: RawConfig,
  doNotUseBuiltinSchemas: boolean
): SchemaRegistry {
  // User schemas override builtins with the same name.
  return new SchemaRegistry(rawConfig.schemas, doNotUseBuiltinSchemas ? undefined : builtinSchemas);
}

export class Config {
  private readonly rules: readonly ResolvedRule[];

  constructor(configPath: string, doNotUseBuiltinSchemas: boolean) {
    const { rawConfig, ruleOriginDirectories } = readRawConfigWithOrigins(configPath);
    const registry = createSchemaRegistry(rawConfig, doNotUseBuiltinSchemas);
    this.rules = resolveRules(rawConfig, ruleOriginDirectories, registry);
  }

  /**
   * The request body is only read (and parsed) when a schema that gets
   * evaluated inspects it, or when a hook runs.
   */
  async check(request: Request, customMetadata?: CustomMetadata): Promise<boolean> {
    const decomposedRequestWith = lazilyDecomposeRequest(request, customMetadata);

    for (let index = 0; index < this.rules.length; index++) {
      const rule = this.rules[index]!;
      if (!(await matches(rule.scope, decomposedRequestWith))) continue;

      if (rule.body.kind === 'list') {
        return matchesAny(rule.body.schemas, decomposedRequestWith);
      }

      // Object form: hooks AND schemas (each vacuously true if empty/absent).
      // Hooks run first so that hooks like "audit-log" happen even if the schemas don't match.
      if (rule.body.hooks.length > 0) {
        const decomposedRequest = await decomposedRequestWith(allBodyFields);
        const outcome = await runHooksAll(rule.body.hooks, decomposedRequest, index);
        if (outcome.kind === 'rejected') return false;
      }

      return (
        rule.body.schemaAny.length === 0 || matchesAny(rule.body.schemaAny, decomposedRequestWith)
      );
    }

    // No rule matched — reject by default
    return false;
  }
}

async function matches(
  schema: RequestSchema,
  decomposedRequestWith: LazilyDecomposedRequest
): Promise<boolean> {
  return schema.match(await decomposedRequestWith(schema.inspectedBodyFields));
}

async function matchesAny(
  schemas: readonly RequestSchema[],
  decomposedRequestWith: LazilyDecomposedRequest
): Promise<boolean> {
  for (const schema of schemas) {
    if (await matches(schema, decomposedRequestWith)) {
      return true;
    }
  }
  return false;
}

export function readRawConfig(configPath: string): RawConfig {
  return readRawConfigWithOrigins(configPath).rawConfig;
}

function readRawConfigWithOrigins(configPath: string): RawConfigWithOrigins {
  return readRawConfigRecursive(configPath, []);
}

function readSingleRawConfig(configPath: string): RawConfig {
  if (!existsSync(configPath)) {
    return { schemas: {}, rules: [] };
  }

  let content: string;
  try {
    content = readFileSync(configPath, 'utf-8');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`Failed to read config file "${configPath}": ${message}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`Failed to parse config file "${configPath}": ${message}`);
  }

  const validationResult = rawConfigValidator.validate(parsed);
  if (!validationResult.valid) {
    const errors = validationResult.errors
      .map((error) => {
        const path = error.instanceLocation || '#';
        return `${path}: ${error.error}`;
      })
      .join('; ');
    throw new ConfigError(`Invalid config file "${configPath}": ${errors}`);
  }

  const validated = parsed as {
    include?: readonly string[];
    schemas?: Readonly<Record<string, Record<string, unknown>>>;
    patterns?: Readonly<Record<string, Record<string, unknown>>>;
    rules?: readonly RawRule[];
  };

  // Merge "patterns" (deprecated) and "schemas"; "schemas" takes precedence.
  const mergedSchemas: Record<string, Record<string, unknown>> = {
    ...(validated.patterns ?? {}),
    ...(validated.schemas ?? {}),
  };

  return {
    include: validated.include,
    schemas: mergedSchemas,
    rules: validated.rules ?? [],
  };
}

function readRawConfigRecursive(
  configPath: string,
  visitedPaths: readonly string[]
): RawConfigWithOrigins {
  const absolutePath = resolve(configPath);

  if (visitedPaths.includes(absolutePath)) {
    const cycle = [...visitedPaths, absolutePath].join(' -> ');
    throw new ConfigError(`Circular include detected: ${cycle}`);
  }

  const currentConfig = readSingleRawConfig(absolutePath);
  const currentDirectory = dirname(absolutePath);

  let mergedSchemas: Record<string, Record<string, unknown>> = {};
  let mergedRules: RawRule[] = [];
  let mergedRuleOriginDirectories: string[] = [];

  if (currentConfig.include !== undefined && currentConfig.include.length > 0) {
    const newVisitedPaths = [...visitedPaths, absolutePath];

    for (const includePath of currentConfig.include) {
      const resolvedIncludePath = resolve(currentDirectory, includePath);
      const included = readRawConfigRecursive(resolvedIncludePath, newVisitedPaths);
      mergedSchemas = { ...mergedSchemas, ...included.rawConfig.schemas };
      mergedRules = [...mergedRules, ...included.rawConfig.rules];
      mergedRuleOriginDirectories = [
        ...mergedRuleOriginDirectories,
        ...included.ruleOriginDirectories,
      ];
    }
  }

  // The current config's own schemas override included ones; the current
  // config's own rules are appended after included rules.
  mergedSchemas = { ...mergedSchemas, ...currentConfig.schemas };
  mergedRules = [...mergedRules, ...currentConfig.rules];
  mergedRuleOriginDirectories = [
    ...mergedRuleOriginDirectories,
    ...new Array<string>(currentConfig.rules.length).fill(currentDirectory),
  ];

  return {
    rawConfig: { schemas: mergedSchemas, rules: mergedRules },
    ruleOriginDirectories: mergedRuleOriginDirectories,
  };
}

export function validateRules(rawConfig: RawConfig, registry: SchemaRegistry): void {
  // Origin directories are not relevant for validation (they only affect
  // hook-path resolution at exec time). Pass empty placeholders.
  const placeholders = rawConfig.rules.map(() => '');
  resolveRules(rawConfig, placeholders, registry);
}

function resolveRules(
  rawConfig: RawConfig,
  ruleOriginDirectories: readonly string[],
  registry: SchemaRegistry
): readonly ResolvedRule[] {
  return rawConfig.rules.map((ruleObject, index) => {
    const entries = Object.entries(ruleObject);
    if (entries.length !== 1) {
      throw new ConfigError(
        `Rule at index ${String(index)} must have exactly one key, got ${String(entries.length)}`
      );
    }

    const [scopeName, body] = entries[0]!;
    const scope = resolveSchema(scopeName, registry, `scope of rule at index ${String(index)}`);
    const originDirectory = ruleOriginDirectories[index] ?? '';

    if (isListRuleBody(body)) {
      const schemas = body.map((schemaName) =>
        resolveSchema(
          schemaName,
          registry,
          `permission "${schemaName}" in rule at index ${String(index)}`
        )
      );
      return { scope, body: { kind: 'list', schemas } };
    }

    const objectBody = body;
    const schemaAnyNames = objectBody.schemas ?? [];
    const hookStrings = objectBody.hooks ?? [];

    const schemaAny = schemaAnyNames.map((schemaName) =>
      resolveSchema(
        schemaName,
        registry,
        `schemas entry "${schemaName}" in rule at index ${String(index)}`
      )
    );
    const hooks: readonly HookSpec[] = hookStrings.map((hookString) => ({
      hookString,
      configDirectory: originDirectory,
    }));

    return { scope, body: { kind: 'object', schemaAny, hooks } };
  });
}

function isListRuleBody(body: RawRuleBody): body is readonly string[] {
  return Array.isArray(body);
}

function resolveSchema(name: string, registry: SchemaRegistry, context: string): RequestSchema {
  const schema = registry.get(name);
  if (schema === undefined) {
    throw new RequestSchemaError(`Unknown schema "${name}" used in ${context}`);
  }
  return schema;
}
