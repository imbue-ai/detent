/**
 * A plain-object representation of an HTTP request, suitable for JSON schema validation.
 *
 * Canonical forms (enforced by decomposeRequest):
 *  - protocol: lowercase  (e.g. "https")
 *  - domain:   lowercase  (e.g. "api.github.com")
 *  - method:   UPPERCASE  (e.g. "GET")
 *  - headers:  keys are lowercase (e.g. "content-type")
 */

/**
 * Caller-supplied metadata that is not derived from the request itself
 * (e.g. the identity of the agent making the request). Subfields are
 * arbitrary; schemas and hooks can inspect them.
 */
export type CustomMetadata = Readonly<Record<string, unknown>>;

interface DecomposedRequestCoreFields {
  readonly protocol: string;
  readonly domain: string;
  readonly port: number;
  readonly path: string;
  readonly method: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly queryParams: Readonly<Record<string, string>>;
  readonly body: string | undefined;
}

/**
 * `parsedBody` is the structured form of the body. It is only present when the
 * raw body could be parsed into a structured value, which currently happens for
 * JSON request bodies. Other content types (e.g. XML, GraphQL) may be supported
 * later. `customMetadata` is only present when the caller supplied it.
 */
export type DecomposedRequest = DecomposedRequestCoreFields & {
  readonly parsedBody?: unknown;
  readonly customMetadata?: CustomMetadata;
};

// Listing every key explicitly is enforced by the `Record<keyof ...>` type, so
// the set of valid property names cannot drift from `DecomposedRequest`.
const decomposedRequestPropertyNameFlags: Record<keyof DecomposedRequest, true> = {
  protocol: true,
  domain: true,
  port: true,
  path: true,
  method: true,
  headers: true,
  queryParams: true,
  body: true,
  parsedBody: true,
  customMetadata: true,
};

export const decomposedRequestPropertyNames: ReadonlySet<string> = new Set(
  Object.keys(decomposedRequestPropertyNameFlags)
);

function isJsonContentType(contentType: string | undefined): boolean {
  if (contentType === undefined) {
    return false;
  }
  const mediaType = contentType.split(';', 1)[0]!.trim().toLowerCase();
  return mediaType === 'application/json' || mediaType.endsWith('+json');
}

function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Which of the body-derived fields of a decomposed request somebody looks at.
 * Reading and parsing the body is costly for large requests, so it only
 * happens for the fields that are actually inspected.
 */
export interface InspectedBodyFields {
  readonly body: boolean;
  readonly parsedBody: boolean;
}

export const noBodyFields: InspectedBodyFields = { body: false, parsedBody: false };
export const allBodyFields: InspectedBodyFields = { body: true, parsedBody: true };

export type LazilyDecomposedRequest = (
  inspectedBodyFields: InspectedBodyFields
) => Promise<DecomposedRequest>;

export type DecomposedUrl = Pick<
  DecomposedRequest,
  'protocol' | 'domain' | 'port' | 'path' | 'queryParams'
>;

/** The fields of a decomposed request that come from its URL. */
export function decomposeUrl(url: URL): DecomposedUrl {
  const queryParams: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    queryParams[key] = value;
  });

  const protocol = url.protocol.replace(/:$/, '').toLowerCase();
  const defaultPort = protocol === 'https' ? 443 : 80;
  return {
    protocol,
    domain: url.hostname.toLowerCase(),
    port: url.port === '' ? defaultPort : Number(url.port),
    path: url.pathname,
    queryParams,
  };
}

/**
 * Decompose a request without reading its body up front. The returned function
 * yields the decomposed request with only the requested body-derived fields
 * populated (the others look like those of a request without a body). The body
 * is read and parsed at most once, no matter how many times the function is called.
 */
export function lazilyDecomposeRequest(
  request: Request,
  customMetadata?: CustomMetadata
): LazilyDecomposedRequest {
  const { protocol, domain, port, path, queryParams } = decomposeUrl(new URL(request.url));

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  const method = request.method.toUpperCase();

  const hasBody = request.body !== null;
  const hasJsonBody = hasBody && isJsonContentType(headers['content-type']);

  let bodyPromise: Promise<string | undefined> | undefined;
  const readBody = (): Promise<string | undefined> => {
    bodyPromise ??= request
      .clone()
      .text()
      .then((text) => (text === '' ? undefined : text));
    return bodyPromise;
  };

  let parsedBodyPromise: Promise<unknown> | undefined;
  const readParsedBody = (): Promise<unknown> => {
    parsedBodyPromise ??= readBody().then((body) =>
      body === undefined ? undefined : tryParseJson(body)
    );
    return parsedBodyPromise;
  };

  return async (inspectedBodyFields) => {
    const body = inspectedBodyFields.body && hasBody ? await readBody() : undefined;
    const parsedBody =
      inspectedBodyFields.parsedBody && hasJsonBody ? await readParsedBody() : undefined;

    return {
      protocol,
      domain,
      port,
      path,
      method,
      headers,
      queryParams,
      body,
      ...(parsedBody === undefined ? {} : { parsedBody }),
      ...(customMetadata === undefined ? {} : { customMetadata }),
    };
  };
}

export async function decomposeRequest(
  request: Request,
  customMetadata?: CustomMetadata
): Promise<DecomposedRequest> {
  return lazilyDecomposeRequest(request, customMetadata)(allBodyFields);
}
