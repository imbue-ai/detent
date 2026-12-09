import { describe, it, expect } from 'vitest';
import { SchemaRegistry, getAllBuiltinSchemas } from '../src/schemas/requestSchema.js';
import type { DecomposedRequest } from '../src/decomposedRequest.js';

const builtinRegistry = new SchemaRegistry(getAllBuiltinSchemas());

function makeRequest(overrides: Partial<DecomposedRequest> = {}): DecomposedRequest {
  return {
    protocol: 'https',
    domain: 'example.com',
    port: 443,
    path: '/',
    method: 'GET',
    headers: {},
    queryParams: {},
    body: undefined,
    ...overrides,
  };
}

function expectSchemaExists(name: string) {
  expect(builtinRegistry.get(name), `Expected builtin schema "${name}" to exist`).toBeDefined();
}

describe('builtin schemas: aws', () => {
  it('aws scope matches regional endpoints', () => {
    expectSchemaExists('aws');
    expect(
      builtinRegistry.get('aws')!.match(makeRequest({ domain: 'ec2.us-east-1.amazonaws.com' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('aws')!.match(makeRequest({ domain: 's3.us-west-2.amazonaws.com' }))
    ).toBe(true);
  });

  it('aws scope matches global endpoints without region', () => {
    expect(builtinRegistry.get('aws')!.match(makeRequest({ domain: 'ec2.amazonaws.com' }))).toBe(
      true
    );
    expect(builtinRegistry.get('aws')!.match(makeRequest({ domain: 'iam.amazonaws.com' }))).toBe(
      true
    );
  });

  it('aws scope rejects unrelated domains', () => {
    expect(
      builtinRegistry.get('aws')!.match(makeRequest({ domain: 'amazonaws.example.com' }))
    ).toBe(false);
  });

  it('service-specific schemas match regional endpoints', () => {
    const regionalEndpoints: Record<string, string> = {
      'aws-ec2': 'ec2.us-east-1.amazonaws.com',
      'aws-lambda': 'lambda.us-west-2.amazonaws.com',
      'aws-dynamodb': 'dynamodb.eu-west-1.amazonaws.com',
      'aws-cloudformation': 'cloudformation.us-east-1.amazonaws.com',
      'aws-logs': 'logs.us-east-1.amazonaws.com',
      'aws-cloudwatch': 'monitoring.us-east-1.amazonaws.com',
      'aws-sns': 'sns.us-east-1.amazonaws.com',
      'aws-sqs': 'sqs.us-east-1.amazonaws.com',
      'aws-ssm': 'ssm.us-east-1.amazonaws.com',
      'aws-secretsmanager': 'secretsmanager.us-east-1.amazonaws.com',
      'aws-ecs': 'ecs.us-east-1.amazonaws.com',
      'aws-ecr': 'ecr.us-east-1.amazonaws.com',
      'aws-eks': 'eks.us-east-1.amazonaws.com',
      'aws-bedrock': 'bedrock.us-east-1.amazonaws.com',
      'aws-rds': 'rds.us-east-1.amazonaws.com',
      'aws-kms': 'kms.us-east-1.amazonaws.com',
      'aws-elb': 'elasticloadbalancing.us-east-1.amazonaws.com',
      'aws-cloudtrail': 'cloudtrail.us-east-1.amazonaws.com',
      'aws-eventbridge': 'events.us-east-1.amazonaws.com',
      'aws-kinesis': 'kinesis.us-east-1.amazonaws.com',
      'aws-s3': 's3.us-east-1.amazonaws.com',
      'aws-iam': 'iam.us-east-1.amazonaws.com',
      'aws-sts': 'sts.us-east-1.amazonaws.com',
      'aws-route53': 'route53.us-east-1.amazonaws.com',
      'aws-cloudfront': 'cloudfront.us-east-1.amazonaws.com',
    };

    for (const [schema, domain] of Object.entries(regionalEndpoints)) {
      expectSchemaExists(schema);
      expect(
        builtinRegistry.get(schema)!.match(makeRequest({ domain })),
        `Expected "${schema}" to match regional domain "${domain}"`
      ).toBe(true);
    }
  });

  it('service-specific schemas match global endpoints without region', () => {
    const globalEndpoints: Record<string, string> = {
      'aws-ec2': 'ec2.amazonaws.com',
      'aws-lambda': 'lambda.amazonaws.com',
      'aws-dynamodb': 'dynamodb.amazonaws.com',
      'aws-cloudformation': 'cloudformation.amazonaws.com',
      'aws-logs': 'logs.amazonaws.com',
      'aws-cloudwatch': 'monitoring.amazonaws.com',
      'aws-sns': 'sns.amazonaws.com',
      'aws-sqs': 'sqs.amazonaws.com',
      'aws-ssm': 'ssm.amazonaws.com',
      'aws-secretsmanager': 'secretsmanager.amazonaws.com',
      'aws-ecs': 'ecs.amazonaws.com',
      'aws-ecr': 'ecr.amazonaws.com',
      'aws-eks': 'eks.amazonaws.com',
      'aws-bedrock': 'bedrock.amazonaws.com',
      'aws-rds': 'rds.amazonaws.com',
      'aws-kms': 'kms.amazonaws.com',
      'aws-elb': 'elasticloadbalancing.amazonaws.com',
      'aws-cloudtrail': 'cloudtrail.amazonaws.com',
      'aws-eventbridge': 'events.amazonaws.com',
      'aws-kinesis': 'kinesis.amazonaws.com',
      'aws-s3': 's3.amazonaws.com',
      'aws-iam': 'iam.amazonaws.com',
      'aws-sts': 'sts.amazonaws.com',
      'aws-route53': 'route53.amazonaws.com',
      'aws-cloudfront': 'cloudfront.amazonaws.com',
    };

    for (const [schema, domain] of Object.entries(globalEndpoints)) {
      expectSchemaExists(schema);
      expect(
        builtinRegistry.get(schema)!.match(makeRequest({ domain })),
        `Expected "${schema}" to match global domain "${domain}"`
      ).toBe(true);
    }
  });

  it('service-specific schemas match FIPS endpoints', () => {
    expectSchemaExists('aws-ec2');
    expect(
      builtinRegistry
        .get('aws-ec2')!
        .match(makeRequest({ domain: 'ec2-fips.us-east-1.amazonaws.com' }))
    ).toBe(true);

    expectSchemaExists('aws-s3');
    expect(
      builtinRegistry
        .get('aws-s3')!
        .match(makeRequest({ domain: 's3-fips.us-east-1.amazonaws.com' }))
    ).toBe(true);
  });

  it('service-specific schemas reject unrelated services', () => {
    expect(
      builtinRegistry
        .get('aws-ec2')!
        .match(makeRequest({ domain: 'lambda.us-east-1.amazonaws.com' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('aws-lambda')!
        .match(makeRequest({ domain: 'ec2.us-east-1.amazonaws.com' }))
    ).toBe(false);
  });

  it('aws-s3 matches bucket-style domains', () => {
    expectSchemaExists('aws-s3');
    expect(
      builtinRegistry
        .get('aws-s3')!
        .match(makeRequest({ domain: 'my-bucket.s3.us-east-1.amazonaws.com' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('aws-s3')!.match(makeRequest({ domain: 'my-bucket.s3.amazonaws.com' }))
    ).toBe(true);
  });

  it('aws-s3-read matches GET to S3 and rejects POST', () => {
    expectSchemaExists('aws-s3-read');
    expect(
      builtinRegistry
        .get('aws-s3-read')!
        .match(makeRequest({ domain: 's3.us-east-1.amazonaws.com', method: 'GET' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('aws-s3-read')!
        .match(makeRequest({ domain: 's3.us-east-1.amazonaws.com', method: 'POST' }))
    ).toBe(false);
  });

  it('aws-s3-write matches POST to S3 and rejects GET', () => {
    expectSchemaExists('aws-s3-write');
    expect(
      builtinRegistry
        .get('aws-s3-write')!
        .match(makeRequest({ domain: 's3.us-east-1.amazonaws.com', method: 'PUT' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('aws-s3-write')!
        .match(makeRequest({ domain: 's3.us-east-1.amazonaws.com', method: 'GET' }))
    ).toBe(false);
  });

  it('aws-ecr matches prefixed domains', () => {
    expectSchemaExists('aws-ecr');
    expect(
      builtinRegistry
        .get('aws-ecr')!
        .match(makeRequest({ domain: 'api.ecr.us-east-1.amazonaws.com' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('aws-ecr')!
        .match(makeRequest({ domain: 'dkr.ecr.us-east-1.amazonaws.com' }))
    ).toBe(true);
  });

  it('aws-bedrock matches runtime subdomain', () => {
    expectSchemaExists('aws-bedrock');
    expect(
      builtinRegistry
        .get('aws-bedrock')!
        .match(makeRequest({ domain: 'bedrock-runtime.us-east-1.amazonaws.com' }))
    ).toBe(true);
  });
});

describe('builtin schemas: calendly', () => {
  it('calendly scope matches api.calendly.com', () => {
    expectSchemaExists('calendly-api');
    const request = makeRequest({ domain: 'api.calendly.com', path: '/users/me' });
    expect(builtinRegistry.get('calendly-api')!.match(request)).toBe(true);
  });

  it('calendly scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'calendly.example.com' });
    expect(builtinRegistry.get('calendly-api')!.match(request)).toBe(false);
  });

  it('calendly-read-event-types matches GET to /event_types path', () => {
    expectSchemaExists('calendly-read-event-types');
    expect(
      builtinRegistry
        .get('calendly-read-event-types')!
        .match(makeRequest({ method: 'GET', path: '/event_types' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('calendly-read-event-types')!
        .match(makeRequest({ method: 'GET', path: '/scheduled_events' }))
    ).toBe(false);
  });

  it('calendly-write-webhooks matches POST to /webhook_subscriptions path', () => {
    expectSchemaExists('calendly-write-webhooks');
    expect(
      builtinRegistry
        .get('calendly-write-webhooks')!
        .match(makeRequest({ method: 'POST', path: '/webhook_subscriptions' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('calendly-write-webhooks')!
        .match(makeRequest({ method: 'POST', path: '/event_types' }))
    ).toBe(false);
  });
});

describe('builtin schemas: coolify', () => {
  it('coolify scope matches the coolify API domain', () => {
    expectSchemaExists('coolify-api');
    const request = makeRequest({ domain: 'app.coolify.io', path: '/api/v1/servers' });
    expect(builtinRegistry.get('coolify-api')!.match(request)).toBe(true);
  });

  it('coolify-read-all matches GET requests', () => {
    expectSchemaExists('coolify-read-all');
    const get = makeRequest({ method: 'GET' });
    expect(builtinRegistry.get('coolify-read-all')!.match(get)).toBe(true);
  });

  it('coolify-write-all rejects GET requests', () => {
    expectSchemaExists('coolify-write-all');
    const get = makeRequest({ method: 'GET' });
    expect(builtinRegistry.get('coolify-write-all')!.match(get)).toBe(false);
  });

  it('coolify-deployments matches deployment-related paths', () => {
    expectSchemaExists('coolify-deployments');
    const request = makeRequest({ path: '/api/v1/deployments' });
    expect(builtinRegistry.get('coolify-deployments')!.match(request)).toBe(true);
  });
});

describe('builtin schemas: discord', () => {
  it('discord scope matches discord.com', () => {
    expectSchemaExists('discord-api');
    const request = makeRequest({ domain: 'discord.com', path: '/api/v10/channels/123' });
    expect(builtinRegistry.get('discord-api')!.match(request)).toBe(true);
  });

  it('discord scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'discordapp.example.com' });
    expect(builtinRegistry.get('discord-api')!.match(request)).toBe(false);
  });

  it('discord-read-guilds matches GET to guilds path', () => {
    expectSchemaExists('discord-read-guilds');
    expect(
      builtinRegistry
        .get('discord-read-guilds')!
        .match(makeRequest({ method: 'GET', path: '/api/v10/guilds/123456' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('discord-read-guilds')!
        .match(makeRequest({ method: 'GET', path: '/api/v10/channels/123' }))
    ).toBe(false);
  });

  it('discord-write-messages matches POST to channel messages path', () => {
    expectSchemaExists('discord-write-messages');
    expect(
      builtinRegistry
        .get('discord-write-messages')!
        .match(makeRequest({ method: 'POST', path: '/api/v10/channels/123/messages' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('discord-write-messages')!
        .match(makeRequest({ method: 'POST', path: '/api/v10/guilds/456' }))
    ).toBe(false);
  });
});

describe('builtin schemas: dropbox', () => {
  it('dropbox scope matches api.dropboxapi.com', () => {
    expectSchemaExists('dropbox-api');
    const request = makeRequest({ domain: 'api.dropboxapi.com', path: '/2/files/list_folder' });
    expect(builtinRegistry.get('dropbox-api')!.match(request)).toBe(true);
  });

  it('dropbox scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'dropbox.example.com' });
    expect(builtinRegistry.get('dropbox-api')!.match(request)).toBe(false);
  });

  it('dropbox-files-read matches read paths like list_folder', () => {
    expectSchemaExists('dropbox-files-read');
    expect(
      builtinRegistry
        .get('dropbox-files-read')!
        .match(makeRequest({ path: '/2/files/list_folder' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('dropbox-files-read')!.match(makeRequest({ path: '/2/files/upload' }))
    ).toBe(false);
  });

  it('dropbox-sharing-read matches sharing read paths', () => {
    expectSchemaExists('dropbox-sharing-read');
    expect(
      builtinRegistry
        .get('dropbox-sharing-read')!
        .match(makeRequest({ path: '/2/sharing/list_folders' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('dropbox-sharing-read')!
        .match(makeRequest({ path: '/2/sharing/add_folder_member' }))
    ).toBe(false);
  });
});

describe('builtin schemas: figma', () => {
  it('figma scope matches api.figma.com', () => {
    expectSchemaExists('figma-api');
    const request = makeRequest({ domain: 'api.figma.com', path: '/v1/files/abc123' });
    expect(builtinRegistry.get('figma-api')!.match(request)).toBe(true);
  });

  it('figma scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'figma.example.com' });
    expect(builtinRegistry.get('figma-api')!.match(request)).toBe(false);
  });

  it('figma-read-files matches GET to /v1/files path', () => {
    expectSchemaExists('figma-read-files');
    expect(
      builtinRegistry
        .get('figma-read-files')!
        .match(makeRequest({ method: 'GET', path: '/v1/files/abc123' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('figma-read-files')!
        .match(makeRequest({ method: 'GET', path: '/v1/projects/456' }))
    ).toBe(false);
  });

  it('figma-write-comments matches POST to comments path', () => {
    expectSchemaExists('figma-write-comments');
    expect(
      builtinRegistry
        .get('figma-write-comments')!
        .match(makeRequest({ method: 'POST', path: '/v1/files/abc123/comments' }))
    ).toBe(true);
  });
});

describe('builtin schemas: github', () => {
  it('github scope matches api.github.com', () => {
    expectSchemaExists('github-rest-api');
    const request = makeRequest({ domain: 'api.github.com', path: '/repos/octocat/hello' });
    expect(builtinRegistry.get('github-rest-api')!.match(request)).toBe(true);
  });

  it('github scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'github.example.com' });
    expect(builtinRegistry.get('github-rest-api')!.match(request)).toBe(false);
  });

  it('github scope rejects graphql endpoint', () => {
    const request = makeRequest({ domain: 'api.github.com', path: '/graphql' });
    expect(builtinRegistry.get('github-rest-api')!.match(request)).toBe(false);
  });

  it('github scope allows paths that contain graphql as a substring', () => {
    const request = makeRequest({ domain: 'api.github.com', path: '/repos/owner/graphql-tools' });
    expect(builtinRegistry.get('github-rest-api')!.match(request)).toBe(true);
  });

  it('github-graphql-api matches the graphql endpoint', () => {
    expectSchemaExists('github-graphql-api');
    const schema = builtinRegistry.get('github-graphql-api')!;
    expect(schema.match(makeRequest({ domain: 'api.github.com', path: '/graphql' }))).toBe(true);
    expect(
      schema.match(makeRequest({ domain: 'api.github.com', path: '/repos/octocat/hello' }))
    ).toBe(false);
    expect(schema.match(makeRequest({ domain: 'github.example.com', path: '/graphql' }))).toBe(
      false
    );
  });

  it('github-read-issues matches issues path but not pulls', () => {
    expectSchemaExists('github-read-issues');
    expect(
      builtinRegistry
        .get('github-read-issues')!
        .match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/issues' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('github-read-issues')!
        .match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/pulls' }))
    ).toBe(false);
  });

  it('github-read-repos matches repository contents and repository listings', () => {
    expectSchemaExists('github-read-repos');
    const schema = builtinRegistry.get('github-read-repos')!;
    const matchingPaths = [
      '/repos/octocat/Hello-World',
      '/repos/octocat/Hello-World/contents/README.md',
      '/user/repos',
      '/users/octocat/repos',
      '/orgs/github/repos',
    ];
    for (const path of matchingPaths) {
      expect(schema.match(makeRequest({ method: 'GET', path })), path).toBe(true);
    }
    const rejectedPaths = [
      '/user',
      '/user/emails',
      '/user/repos/extra',
      '/users/octocat',
      '/users/octocat/gists',
      '/orgs/github',
      '/orgs/github/members',
    ];
    for (const path of rejectedPaths) {
      expect(schema.match(makeRequest({ method: 'GET', path })), path).toBe(false);
    }
    expect(schema.match(makeRequest({ method: 'POST', path: '/user/repos' }))).toBe(false);
  });

  it('github-write-repos matches repository modifications and repository creation', () => {
    expectSchemaExists('github-write-repos');
    const schema = builtinRegistry.get('github-write-repos')!;
    const matchingPaths = [
      '/repos/octocat/Hello-World/contents/README.md',
      '/user/repos',
      '/orgs/github/repos',
    ];
    for (const path of matchingPaths) {
      expect(schema.match(makeRequest({ method: 'POST', path })), path).toBe(true);
    }
    const rejectedPaths = [
      '/user',
      '/user/keys',
      '/user/repos/extra',
      '/users/octocat/repos',
      '/orgs/github',
      '/orgs/github/teams',
    ];
    for (const path of rejectedPaths) {
      expect(schema.match(makeRequest({ method: 'POST', path })), path).toBe(false);
    }
    expect(schema.match(makeRequest({ method: 'GET', path: '/user/repos' }))).toBe(false);
  });

  it('github-search matches /search paths', () => {
    expectSchemaExists('github-search');
    expect(
      builtinRegistry
        .get('github-search')!
        .match(makeRequest({ method: 'GET', path: '/search/repositories' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('github-search')!
        .match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World' }))
    ).toBe(false);
  });

  it('github-git scope matches git smart-HTTP endpoints on github.com', () => {
    expectSchemaExists('github-git');
    const gitSchema = builtinRegistry.get('github-git')!;
    expect(
      gitSchema.match(makeRequest({ domain: 'github.com', path: '/octocat/Hello-World/info/refs' }))
    ).toBe(true);
    expect(
      gitSchema.match(
        makeRequest({ domain: 'github.com', path: '/octocat/Hello-World/git-upload-pack' })
      )
    ).toBe(true);
    expect(
      gitSchema.match(
        makeRequest({ domain: 'github.com', path: '/octocat/Hello-World/git-receive-pack' })
      )
    ).toBe(true);
  });

  it('github-git scope rejects api domain and ordinary repo pages', () => {
    const gitSchema = builtinRegistry.get('github-git')!;
    expect(
      gitSchema.match(
        makeRequest({ domain: 'api.github.com', path: '/octocat/Hello-World/info/refs' })
      )
    ).toBe(false);
    expect(
      gitSchema.match(makeRequest({ domain: 'github.com', path: '/octocat/Hello-World' }))
    ).toBe(false);
  });

  it('github-git-read matches fetch operations but not push operations', () => {
    expectSchemaExists('github-git-read');
    const readSchema = builtinRegistry.get('github-git-read')!;
    expect(
      readSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'GET',
          path: '/octocat/Hello-World/info/refs',
          queryParams: { service: 'git-upload-pack' },
        })
      )
    ).toBe(true);
    expect(
      readSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'POST',
          path: '/octocat/Hello-World/git-upload-pack',
        })
      )
    ).toBe(true);
    // info/refs advertising the receive-pack (push) service is not a read.
    expect(
      readSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'GET',
          path: '/octocat/Hello-World/info/refs',
          queryParams: { service: 'git-receive-pack' },
        })
      )
    ).toBe(false);
    expect(
      readSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'POST',
          path: '/octocat/Hello-World/git-receive-pack',
        })
      )
    ).toBe(false);
  });

  it('github-git-write matches push operations but not fetch operations', () => {
    expectSchemaExists('github-git-write');
    const writeSchema = builtinRegistry.get('github-git-write')!;
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'GET',
          path: '/octocat/Hello-World/info/refs',
          queryParams: { service: 'git-receive-pack' },
        })
      )
    ).toBe(true);
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'POST',
          path: '/octocat/Hello-World/git-receive-pack',
        })
      )
    ).toBe(true);
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'GET',
          path: '/octocat/Hello-World/info/refs',
          queryParams: { service: 'git-upload-pack' },
        })
      )
    ).toBe(false);
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'github.com',
          method: 'POST',
          path: '/octocat/Hello-World/git-upload-pack',
        })
      )
    ).toBe(false);
  });

  it('github-read-activity matches starring and watching reads', () => {
    expectSchemaExists('github-read-activity');
    const schema = builtinRegistry.get('github-read-activity')!;
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/stargazers' }))
    ).toBe(true);
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/subscribers' }))
    ).toBe(true);
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/subscription' }))
    ).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/user/starred' }))).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/user/subscriptions' }))).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/users/octocat/starred' }))).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/users/octocat/subscriptions' }))).toBe(
      true
    );
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/issues' }))
    ).toBe(false);
  });

  it('github-read-activity matches events and feeds reads', () => {
    const schema = builtinRegistry.get('github-read-activity')!;
    expect(schema.match(makeRequest({ method: 'GET', path: '/events' }))).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/feeds' }))).toBe(true);
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World/events' }))
    ).toBe(true);
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/networks/octocat/Hello-World/events' }))
    ).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/orgs/github/events' }))).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/users/octocat/events/public' }))).toBe(
      true
    );
    expect(
      schema.match(makeRequest({ method: 'GET', path: '/users/octocat/received_events' }))
    ).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/repos/octocat/Hello-World' }))).toBe(
      false
    );
  });

  it('github-write-activity matches starring and subscription writes', () => {
    expectSchemaExists('github-write-activity');
    const schema = builtinRegistry.get('github-write-activity')!;
    expect(
      schema.match(makeRequest({ method: 'PUT', path: '/user/starred/octocat/Hello-World' }))
    ).toBe(true);
    expect(
      schema.match(makeRequest({ method: 'DELETE', path: '/user/starred/octocat/Hello-World' }))
    ).toBe(true);
    expect(
      schema.match(makeRequest({ method: 'PUT', path: '/repos/octocat/Hello-World/subscription' }))
    ).toBe(true);
    expect(
      schema.match(
        makeRequest({ method: 'DELETE', path: '/repos/octocat/Hello-World/subscription' })
      )
    ).toBe(true);
    expect(schema.match(makeRequest({ method: 'GET', path: '/user/starred' }))).toBe(false);
  });
});

describe('builtin schemas: gitlab', () => {
  it('gitlab scope matches gitlab.com', () => {
    expectSchemaExists('gitlab-api');
    const request = makeRequest({ domain: 'gitlab.com', path: '/api/v4/projects' });
    expect(builtinRegistry.get('gitlab-api')!.match(request)).toBe(true);
  });

  it('gitlab scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'gitlab.example.com' });
    expect(builtinRegistry.get('gitlab-api')!.match(request)).toBe(false);
  });

  it('gitlab-read-merge-requests matches merge_requests path', () => {
    expectSchemaExists('gitlab-read-merge-requests');
    expect(
      builtinRegistry
        .get('gitlab-read-merge-requests')!
        .match(makeRequest({ method: 'GET', path: '/api/v4/projects/42/merge_requests' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('gitlab-read-merge-requests')!
        .match(makeRequest({ method: 'GET', path: '/api/v4/projects/42/issues' }))
    ).toBe(false);
  });

  it('gitlab-write-issues matches POST to issues path', () => {
    expectSchemaExists('gitlab-write-issues');
    expect(
      builtinRegistry
        .get('gitlab-write-issues')!
        .match(makeRequest({ method: 'POST', path: '/api/v4/projects/42/issues' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('gitlab-write-issues')!
        .match(makeRequest({ method: 'POST', path: '/api/v4/projects/42/merge_requests' }))
    ).toBe(false);
  });

  it('gitlab-git scope matches git smart-HTTP endpoints on gitlab.com', () => {
    expectSchemaExists('gitlab-git');
    const gitSchema = builtinRegistry.get('gitlab-git')!;
    expect(
      gitSchema.match(makeRequest({ domain: 'gitlab.com', path: '/group/project.git/info/refs' }))
    ).toBe(true);
    expect(
      gitSchema.match(
        makeRequest({ domain: 'gitlab.com', path: '/group/project.git/git-upload-pack' })
      )
    ).toBe(true);
    expect(
      gitSchema.match(
        makeRequest({ domain: 'gitlab.com', path: '/group/project.git/git-receive-pack' })
      )
    ).toBe(true);
    // Nested groups/subgroups are supported by GitLab.
    expect(
      gitSchema.match(
        makeRequest({ domain: 'gitlab.com', path: '/group/subgroup/project.git/info/refs' })
      )
    ).toBe(true);
  });

  it('gitlab-git scope rejects unrelated domains and ordinary project pages', () => {
    const gitSchema = builtinRegistry.get('gitlab-git')!;
    expect(
      gitSchema.match(
        makeRequest({ domain: 'gitlab.example.com', path: '/group/project.git/info/refs' })
      )
    ).toBe(false);
    expect(gitSchema.match(makeRequest({ domain: 'gitlab.com', path: '/group/project' }))).toBe(
      false
    );
  });

  it('gitlab-git-read matches fetch operations but not push operations', () => {
    expectSchemaExists('gitlab-git-read');
    const readSchema = builtinRegistry.get('gitlab-git-read')!;
    expect(
      readSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'GET',
          path: '/group/project.git/info/refs',
          queryParams: { service: 'git-upload-pack' },
        })
      )
    ).toBe(true);
    expect(
      readSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'POST',
          path: '/group/project.git/git-upload-pack',
        })
      )
    ).toBe(true);
    // info/refs advertising the receive-pack (push) service is not a read.
    expect(
      readSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'GET',
          path: '/group/project.git/info/refs',
          queryParams: { service: 'git-receive-pack' },
        })
      )
    ).toBe(false);
    expect(
      readSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'POST',
          path: '/group/project.git/git-receive-pack',
        })
      )
    ).toBe(false);
  });

  it('gitlab-git-write matches push operations but not fetch operations', () => {
    expectSchemaExists('gitlab-git-write');
    const writeSchema = builtinRegistry.get('gitlab-git-write')!;
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'GET',
          path: '/group/project.git/info/refs',
          queryParams: { service: 'git-receive-pack' },
        })
      )
    ).toBe(true);
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'POST',
          path: '/group/project.git/git-receive-pack',
        })
      )
    ).toBe(true);
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'GET',
          path: '/group/project.git/info/refs',
          queryParams: { service: 'git-upload-pack' },
        })
      )
    ).toBe(false);
    expect(
      writeSchema.match(
        makeRequest({
          domain: 'gitlab.com',
          method: 'POST',
          path: '/group/project.git/git-upload-pack',
        })
      )
    ).toBe(false);
  });
});

describe('builtin schemas: google-analytics', () => {
  it('google-analytics scope matches analyticsadmin.googleapis.com', () => {
    expectSchemaExists('google-analytics-api');
    const request = makeRequest({
      domain: 'analyticsadmin.googleapis.com',
      path: '/v1beta/accounts',
    });
    expect(builtinRegistry.get('google-analytics-api')!.match(request)).toBe(true);
  });

  it('google-analytics-run-reports matches POST to runReport path', () => {
    expectSchemaExists('google-analytics-run-reports');
    expect(
      builtinRegistry
        .get('google-analytics-run-reports')!
        .match(makeRequest({ method: 'POST', path: '/v1beta/properties/12345:runReport' }))
    ).toBe(true);
  });

  it('google-analytics-read-properties matches GET to properties path', () => {
    expectSchemaExists('google-analytics-read-properties');
    expect(
      builtinRegistry
        .get('google-analytics-read-properties')!
        .match(makeRequest({ method: 'GET', path: '/v1beta/properties' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-analytics-read-properties')!
        .match(makeRequest({ method: 'GET', path: '/v1beta/accounts' }))
    ).toBe(false);
  });
});

describe('builtin schemas: google-calendar', () => {
  it('google-calendar scope matches www.googleapis.com with calendar path', () => {
    expectSchemaExists('google-calendar-api');
    const request = makeRequest({
      domain: 'www.googleapis.com',
      path: '/calendar/v3/calendars/primary/events',
    });
    expect(builtinRegistry.get('google-calendar-api')!.match(request)).toBe(true);
  });

  it('google-calendar scope rejects www.googleapis.com with non-calendar path', () => {
    const request = makeRequest({
      domain: 'www.googleapis.com',
      path: '/drive/v3/files',
    });
    expect(builtinRegistry.get('google-calendar-api')!.match(request)).toBe(false);
  });

  it('google-calendar-read-events matches GET with events path', () => {
    expectSchemaExists('google-calendar-read-events');
    expect(
      builtinRegistry
        .get('google-calendar-read-events')!
        .match(makeRequest({ method: 'GET', path: '/calendar/v3/calendars/primary/events' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-calendar-read-events')!
        .match(makeRequest({ method: 'GET', path: '/calendar/v3/users/me/calendarList' }))
    ).toBe(false);
  });

  it('google-calendar-query-freebusy matches POST to freeBusy endpoint', () => {
    expectSchemaExists('google-calendar-query-freebusy');
    expect(
      builtinRegistry
        .get('google-calendar-query-freebusy')!
        .match(makeRequest({ method: 'POST', path: '/calendar/v3/freeBusy' }))
    ).toBe(true);
  });
});

describe('builtin schemas: google-directions', () => {
  it('google-directions scope matches routes.googleapis.com', () => {
    expectSchemaExists('google-directions-api');
    const request = makeRequest({
      domain: 'routes.googleapis.com',
      path: '/directions/v2:computeRoutes',
    });
    expect(builtinRegistry.get('google-directions-api')!.match(request)).toBe(true);
  });

  it('google-directions scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'maps.googleapis.com' });
    expect(builtinRegistry.get('google-directions-api')!.match(request)).toBe(false);
  });

  it('google-directions-compute-routes matches POST to the correct path', () => {
    expectSchemaExists('google-directions-compute-routes');
    const request = makeRequest({
      method: 'POST',
      path: '/directions/v2:computeRoutes',
    });
    expect(builtinRegistry.get('google-directions-compute-routes')!.match(request)).toBe(true);
  });

  it('google-directions-compute-route-matrix rejects GET', () => {
    expectSchemaExists('google-directions-compute-route-matrix');
    const request = makeRequest({
      method: 'GET',
      path: '/distanceMatrix/v2:computeRouteMatrix',
    });
    expect(builtinRegistry.get('google-directions-compute-route-matrix')!.match(request)).toBe(
      false
    );
  });
});

describe('builtin schemas: google-docs', () => {
  it('google-docs scope matches docs.googleapis.com', () => {
    expectSchemaExists('google-docs-api');
    const request = makeRequest({
      domain: 'docs.googleapis.com',
      path: '/v1/documents/abc123',
    });
    expect(builtinRegistry.get('google-docs-api')!.match(request)).toBe(true);
  });

  it('google-docs scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'sheets.googleapis.com' });
    expect(builtinRegistry.get('google-docs-api')!.match(request)).toBe(false);
  });

  it('google-docs-read-documents matches GET to /v1/documents path', () => {
    expectSchemaExists('google-docs-read-documents');
    expect(
      builtinRegistry
        .get('google-docs-read-documents')!
        .match(makeRequest({ method: 'GET', path: '/v1/documents/abc123' }))
    ).toBe(true);
  });

  it('google-docs-create-documents matches POST to /v1/documents', () => {
    expectSchemaExists('google-docs-create-documents');
    expect(
      builtinRegistry
        .get('google-docs-create-documents')!
        .match(makeRequest({ method: 'POST', path: '/v1/documents' }))
    ).toBe(true);
  });
});

describe('builtin schemas: google-drive', () => {
  it('google-drive scope matches www.googleapis.com with drive path', () => {
    expectSchemaExists('google-drive-api');
    const request = makeRequest({
      domain: 'www.googleapis.com',
      path: '/drive/v3/files',
    });
    expect(builtinRegistry.get('google-drive-api')!.match(request)).toBe(true);
  });

  it('google-drive scope rejects www.googleapis.com with non-drive path', () => {
    const request = makeRequest({
      domain: 'www.googleapis.com',
      path: '/calendar/v3/calendars',
    });
    expect(builtinRegistry.get('google-drive-api')!.match(request)).toBe(false);
  });

  it('google-drive-read-files matches GET to files path', () => {
    expectSchemaExists('google-drive-read-files');
    expect(
      builtinRegistry
        .get('google-drive-read-files')!
        .match(makeRequest({ method: 'GET', path: '/drive/v3/files' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-drive-read-files')!
        .match(makeRequest({ method: 'GET', path: '/drive/v3/about' }))
    ).toBe(false);
  });

  it('google-drive-write-comments matches POST to comments path', () => {
    expectSchemaExists('google-drive-write-comments');
    expect(
      builtinRegistry
        .get('google-drive-write-comments')!
        .match(makeRequest({ method: 'POST', path: '/drive/v3/files/abc123/comments' }))
    ).toBe(true);
  });
});

describe('builtin schemas: google-gmail', () => {
  it('google-gmail scope matches gmail.googleapis.com', () => {
    expectSchemaExists('google-gmail-api');
    const request = makeRequest({
      domain: 'gmail.googleapis.com',
      path: '/gmail/v1/users/me/messages',
    });
    expect(builtinRegistry.get('google-gmail-api')!.match(request)).toBe(true);
  });

  it('google-gmail scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'mail.google.com' });
    expect(builtinRegistry.get('google-gmail-api')!.match(request)).toBe(false);
  });

  it('google-gmail-read-messages matches GET with messages path', () => {
    expectSchemaExists('google-gmail-read-messages');
    expect(
      builtinRegistry
        .get('google-gmail-read-messages')!
        .match(makeRequest({ method: 'GET', path: '/gmail/v1/users/me/messages' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-gmail-read-messages')!
        .match(makeRequest({ method: 'GET', path: '/gmail/v1/users/me/labels' }))
    ).toBe(false);
  });

  it('google-gmail-send-messages matches POST to messages/send path', () => {
    expectSchemaExists('google-gmail-send-messages');
    expect(
      builtinRegistry
        .get('google-gmail-send-messages')!
        .match(makeRequest({ method: 'POST', path: '/gmail/v1/users/me/messages/send' }))
    ).toBe(true);
  });

  it('google-gmail-send-messages matches upload variant', () => {
    expect(
      builtinRegistry
        .get('google-gmail-send-messages')!
        .match(makeRequest({ method: 'POST', path: '/upload/gmail/v1/users/me/messages/send' }))
    ).toBe(true);
  });

  it('google-gmail-write-messages matches upload variant', () => {
    expectSchemaExists('google-gmail-write-messages');
    expect(
      builtinRegistry
        .get('google-gmail-write-messages')!
        .match(makeRequest({ method: 'POST', path: '/upload/gmail/v1/users/me/messages' }))
    ).toBe(true);
  });

  it('google-gmail-write-drafts matches upload variant', () => {
    expectSchemaExists('google-gmail-write-drafts');
    expect(
      builtinRegistry
        .get('google-gmail-write-drafts')!
        .match(makeRequest({ method: 'POST', path: '/upload/gmail/v1/users/me/drafts' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-gmail-write-drafts')!
        .match(makeRequest({ method: 'PUT', path: '/upload/gmail/v1/users/me/drafts/abc123' }))
    ).toBe(true);
  });
});

describe('builtin schemas: google-people', () => {
  it('google-people scope matches people.googleapis.com', () => {
    expectSchemaExists('google-people-api');
    const request = makeRequest({
      domain: 'people.googleapis.com',
      path: '/v1/people/me',
    });
    expect(builtinRegistry.get('google-people-api')!.match(request)).toBe(true);
  });

  it('google-people scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'contacts.googleapis.com' });
    expect(builtinRegistry.get('google-people-api')!.match(request)).toBe(false);
  });

  it('google-people-read-contacts matches GET to people path', () => {
    expectSchemaExists('google-people-read-contacts');
    expect(
      builtinRegistry
        .get('google-people-read-contacts')!
        .match(makeRequest({ method: 'GET', path: '/v1/people/me/connections' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-people-read-contacts')!
        .match(makeRequest({ method: 'GET', path: '/v1/contactGroups' }))
    ).toBe(false);
  });

  it('google-people-read-contacts matches GET to colon-method paths', () => {
    expect(
      builtinRegistry
        .get('google-people-read-contacts')!
        .match(makeRequest({ method: 'GET', path: '/v1/people:batchGet' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-people-read-contacts')!
        .match(makeRequest({ method: 'GET', path: '/v1/people:searchContacts' }))
    ).toBe(true);
  });

  it('google-people-write-contacts matches POST to colon-method paths', () => {
    expectSchemaExists('google-people-write-contacts');
    expect(
      builtinRegistry
        .get('google-people-write-contacts')!
        .match(makeRequest({ method: 'POST', path: '/v1/people:createContact' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('google-people-write-contacts')!
        .match(makeRequest({ method: 'POST', path: '/v1/people:batchDeleteContacts' }))
    ).toBe(true);
  });

  it('google-people-read-contact-groups matches GET to colon-method paths', () => {
    expectSchemaExists('google-people-read-contact-groups');
    expect(
      builtinRegistry
        .get('google-people-read-contact-groups')!
        .match(makeRequest({ method: 'GET', path: '/v1/contactGroups:batchGet' }))
    ).toBe(true);
  });

  it('google-people-read-other-contacts matches GET to colon-method paths', () => {
    expectSchemaExists('google-people-read-other-contacts');
    expect(
      builtinRegistry
        .get('google-people-read-other-contacts')!
        .match(makeRequest({ method: 'GET', path: '/v1/otherContacts:search' }))
    ).toBe(true);
  });
});

describe('builtin schemas: google-chat', () => {
  function matches(name: string, method: string, path: string): boolean {
    expectSchemaExists(name);
    return builtinRegistry.get(name)!.match(makeRequest({ method, path }));
  }

  it('google-chat scope matches chat.googleapis.com only', () => {
    expectSchemaExists('google-chat-api');
    const scope = builtinRegistry.get('google-chat-api')!;
    expect(scope.match(makeRequest({ domain: 'chat.googleapis.com', path: '/v1/spaces' }))).toBe(
      true
    );
    expect(scope.match(makeRequest({ domain: 'chat.google.com', path: '/v1/spaces' }))).toBe(false);
  });

  it('google-chat-read-all allows GET and message search but not sending', () => {
    expect(matches('google-chat-read-all', 'GET', '/v1/spaces')).toBe(true);
    expect(matches('google-chat-read-all', 'POST', '/v1/spaces/AAA/messages:search')).toBe(true);
    expect(matches('google-chat-read-all', 'POST', '/v1/spaces/AAA/messages')).toBe(false);
    expect(matches('google-chat-read-all', 'DELETE', '/v1/spaces/AAA')).toBe(false);
  });

  it('google-chat-read-spaces matches listing, getting and finding spaces', () => {
    expect(matches('google-chat-read-spaces', 'GET', '/v1/spaces')).toBe(true);
    expect(matches('google-chat-read-spaces', 'GET', '/v1/spaces/AAA')).toBe(true);
    expect(matches('google-chat-read-spaces', 'GET', '/v1/spaces:findDirectMessage')).toBe(true);
    expect(matches('google-chat-read-spaces', 'GET', '/v1/spaces:search')).toBe(true);
    expect(matches('google-chat-read-spaces', 'GET', '/v1/spaces/AAA/messages')).toBe(false);
    expect(matches('google-chat-read-spaces', 'POST', '/v1/spaces')).toBe(false);
  });

  it('google-chat-write-spaces matches creating, setting up and deleting spaces', () => {
    expect(matches('google-chat-write-spaces', 'POST', '/v1/spaces')).toBe(true);
    expect(matches('google-chat-write-spaces', 'POST', '/v1/spaces:setup')).toBe(true);
    expect(matches('google-chat-write-spaces', 'POST', '/v1/spaces/AAA:completeImport')).toBe(true);
    expect(matches('google-chat-write-spaces', 'DELETE', '/v1/spaces/AAA')).toBe(true);
    expect(matches('google-chat-write-spaces', 'POST', '/v1/spaces/AAA/messages')).toBe(false);
  });

  it('google-chat-read-messages matches messages, reactions, attachments, pins and search', () => {
    expect(matches('google-chat-read-messages', 'GET', '/v1/spaces/AAA/messages')).toBe(true);
    expect(matches('google-chat-read-messages', 'GET', '/v1/spaces/AAA/messages/m.1')).toBe(true);
    expect(
      matches('google-chat-read-messages', 'GET', '/v1/spaces/AAA/messages/m.1/reactions')
    ).toBe(true);
    expect(
      matches('google-chat-read-messages', 'GET', '/v1/spaces/AAA/messages/m.1/attachments/a.1')
    ).toBe(true);
    expect(matches('google-chat-read-messages', 'GET', '/v1/spaces/AAA/messagePins')).toBe(true);
    expect(matches('google-chat-read-messages', 'POST', '/v1/spaces/AAA/messages:search')).toBe(
      true
    );
    expect(matches('google-chat-read-messages', 'POST', '/v1/spaces/AAA/messages')).toBe(false);
    expect(matches('google-chat-read-messages', 'GET', '/v1/spaces/AAA/members')).toBe(false);
  });

  it('google-chat-write-messages matches sending, editing, reacting and uploading', () => {
    expect(matches('google-chat-write-messages', 'POST', '/v1/spaces/AAA/messages')).toBe(true);
    expect(matches('google-chat-write-messages', 'PATCH', '/v1/spaces/AAA/messages/m.1')).toBe(
      true
    );
    expect(
      matches('google-chat-write-messages', 'POST', '/v1/spaces/AAA/messages/m.1/reactions')
    ).toBe(true);
    expect(
      matches('google-chat-write-messages', 'POST', '/upload/v1/spaces/AAA/attachments:upload')
    ).toBe(true);
    expect(matches('google-chat-write-messages', 'POST', '/v1/spaces/AAA/messages:search')).toBe(
      false
    );
    expect(matches('google-chat-write-messages', 'GET', '/v1/spaces/AAA/messages')).toBe(false);
  });

  it('google-chat-read-attachments matches media downloads only', () => {
    expect(
      matches(
        'google-chat-read-attachments',
        'GET',
        '/v1/media/spaces/AAA/messages/m.1/attachments/a.1'
      )
    ).toBe(true);
    expect(
      matches('google-chat-read-attachments', 'POST', '/upload/v1/spaces/AAA/attachments:upload')
    ).toBe(false);
  });

  it('google-chat-read-space-events matches listing and getting events', () => {
    expect(matches('google-chat-read-space-events', 'GET', '/v1/spaces/AAA/spaceEvents')).toBe(
      true
    );
    expect(matches('google-chat-read-space-events', 'GET', '/v1/spaces/AAA/spaceEvents/e.1')).toBe(
      true
    );
    expect(matches('google-chat-read-space-events', 'GET', '/v1/spaces/AAA/messages')).toBe(false);
  });

  it('google-chat members, user settings and custom emojis split reading from writing', () => {
    expect(matches('google-chat-read-members', 'GET', '/v1/spaces/AAA/members')).toBe(true);
    expect(matches('google-chat-read-members', 'POST', '/v1/spaces/AAA/members')).toBe(false);
    expect(matches('google-chat-write-members', 'POST', '/v1/spaces/AAA/members')).toBe(true);
    expect(
      matches('google-chat-read-user-settings', 'GET', '/v1/users/me/spaces/AAA/spaceReadState')
    ).toBe(true);
    expect(
      matches('google-chat-write-user-settings', 'PATCH', '/v1/users/me/spaces/AAA/spaceReadState')
    ).toBe(true);
    expect(matches('google-chat-read-custom-emojis', 'GET', '/v1/customEmojis')).toBe(true);
    expect(matches('google-chat-write-custom-emojis', 'POST', '/v1/customEmojis')).toBe(true);
    expect(matches('google-chat-read-custom-emojis', 'POST', '/v1/customEmojis')).toBe(false);
  });
});

describe('builtin schemas: google-sheets', () => {
  it('google-sheets scope matches sheets.googleapis.com', () => {
    expectSchemaExists('google-sheets-api');
    const request = makeRequest({
      domain: 'sheets.googleapis.com',
      path: '/v4/spreadsheets/abc123',
    });
    expect(builtinRegistry.get('google-sheets-api')!.match(request)).toBe(true);
  });

  it('google-sheets scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'docs.googleapis.com' });
    expect(builtinRegistry.get('google-sheets-api')!.match(request)).toBe(false);
  });

  it('google-sheets-read-values matches GET with values path', () => {
    expectSchemaExists('google-sheets-read-values');
    expect(
      builtinRegistry
        .get('google-sheets-read-values')!
        .match(makeRequest({ method: 'GET', path: '/v4/spreadsheets/abc123/values/Sheet1!A1:B10' }))
    ).toBe(true);
  });

  it('google-sheets-create-spreadsheets matches POST to spreadsheets', () => {
    expectSchemaExists('google-sheets-create-spreadsheets');
    expect(
      builtinRegistry
        .get('google-sheets-create-spreadsheets')!
        .match(makeRequest({ method: 'POST', path: '/v4/spreadsheets' }))
    ).toBe(true);
  });
});

describe('builtin schemas: google-slides', () => {
  it('google-slides scope matches slides.googleapis.com', () => {
    expectSchemaExists('google-slides-api');
    const request = makeRequest({
      domain: 'slides.googleapis.com',
      path: '/v1/presentations/abc123',
    });
    expect(builtinRegistry.get('google-slides-api')!.match(request)).toBe(true);
  });

  it('google-slides scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'sheets.googleapis.com' });
    expect(builtinRegistry.get('google-slides-api')!.match(request)).toBe(false);
  });

  it('google-slides-read-presentations matches GET to /v1/presentations path', () => {
    expectSchemaExists('google-slides-read-presentations');
    expect(
      builtinRegistry
        .get('google-slides-read-presentations')!
        .match(makeRequest({ method: 'GET', path: '/v1/presentations/abc123' }))
    ).toBe(true);
  });

  it('google-slides-create-presentations matches POST to /v1/presentations', () => {
    expectSchemaExists('google-slides-create-presentations');
    expect(
      builtinRegistry
        .get('google-slides-create-presentations')!
        .match(makeRequest({ method: 'POST', path: '/v1/presentations' }))
    ).toBe(true);
  });

  it('google-slides-update-presentations matches POST batchUpdate', () => {
    expectSchemaExists('google-slides-update-presentations');
    expect(
      builtinRegistry
        .get('google-slides-update-presentations')!
        .match(makeRequest({ method: 'POST', path: '/v1/presentations/abc123:batchUpdate' }))
    ).toBe(true);
  });

  it('google-slides-read-pages matches GET to a page thumbnail', () => {
    expectSchemaExists('google-slides-read-pages');
    expect(
      builtinRegistry
        .get('google-slides-read-pages')!
        .match(makeRequest({ method: 'GET', path: '/v1/presentations/abc123/pages/p1/thumbnail' }))
    ).toBe(true);
  });
});

describe('builtin schemas: linear', () => {
  it('linear scope matches api.linear.app', () => {
    expectSchemaExists('linear-api');
    const request = makeRequest({ domain: 'api.linear.app', path: '/graphql' });
    expect(builtinRegistry.get('linear-api')!.match(request)).toBe(true);
  });

  it('linear scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'linear.example.com' });
    expect(builtinRegistry.get('linear-api')!.match(request)).toBe(false);
  });
});

describe('builtin schemas: mailchimp', () => {
  it('mailchimp scope matches the mailchimp API domain', () => {
    expectSchemaExists('mailchimp-api');
    const request = makeRequest({
      domain: 'server.api.mailchimp.com',
      path: '/3.0/campaigns',
    });
    expect(builtinRegistry.get('mailchimp-api')!.match(request)).toBe(true);
  });

  it('mailchimp-read-campaigns matches GET to campaigns path', () => {
    expectSchemaExists('mailchimp-read-campaigns');
    expect(
      builtinRegistry
        .get('mailchimp-read-campaigns')!
        .match(makeRequest({ method: 'GET', path: '/3.0/campaigns' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('mailchimp-read-campaigns')!
        .match(makeRequest({ method: 'GET', path: '/3.0/lists' }))
    ).toBe(false);
  });

  it('mailchimp-write-lists matches POST to lists path', () => {
    expectSchemaExists('mailchimp-write-lists');
    expect(
      builtinRegistry
        .get('mailchimp-write-lists')!
        .match(makeRequest({ method: 'POST', path: '/3.0/lists' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('mailchimp-write-lists')!
        .match(makeRequest({ method: 'POST', path: '/3.0/campaigns' }))
    ).toBe(false);
  });
});

describe('builtin schemas: notion', () => {
  it('notion scope matches api.notion.com', () => {
    expectSchemaExists('notion-api');
    const request = makeRequest({ domain: 'api.notion.com', path: '/v1/pages' });
    expect(builtinRegistry.get('notion-api')!.match(request)).toBe(true);
  });

  it('notion scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'notion.example.com' });
    expect(builtinRegistry.get('notion-api')!.match(request)).toBe(false);
  });

  it('notion-read-pages matches GET to /v1/pages path', () => {
    expectSchemaExists('notion-read-pages');
    expect(
      builtinRegistry
        .get('notion-read-pages')!
        .match(makeRequest({ method: 'GET', path: '/v1/pages/abc123' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('notion-read-pages')!
        .match(makeRequest({ method: 'GET', path: '/v1/databases/abc123' }))
    ).toBe(false);
  });

  it('notion-write-databases matches create and update but not query', () => {
    expectSchemaExists('notion-write-databases');
    expect(
      builtinRegistry
        .get('notion-write-databases')!
        .match(makeRequest({ method: 'POST', path: '/v1/databases' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('notion-write-databases')!
        .match(makeRequest({ method: 'PATCH', path: '/v1/databases/abc123' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('notion-write-databases')!
        .match(makeRequest({ method: 'POST', path: '/v1/databases/abc123/query' }))
    ).toBe(false);
  });

  it('notion-query-databases matches only the query endpoint', () => {
    expectSchemaExists('notion-query-databases');
    expect(
      builtinRegistry
        .get('notion-query-databases')!
        .match(makeRequest({ method: 'POST', path: '/v1/databases/abc123/query' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('notion-query-databases')!
        .match(makeRequest({ method: 'POST', path: '/v1/databases' }))
    ).toBe(false);
  });

  it('notion-read-all matches GET requests', () => {
    expectSchemaExists('notion-read-all');
    expect(
      builtinRegistry
        .get('notion-read-all')!
        .match(makeRequest({ method: 'GET', path: '/v1/pages/abc123' }))
    ).toBe(true);
  });

  it('notion-read-all matches POST to /v1/search', () => {
    expect(
      builtinRegistry
        .get('notion-read-all')!
        .match(makeRequest({ method: 'POST', path: '/v1/search' }))
    ).toBe(true);
  });

  it('notion-read-all rejects POST to other paths', () => {
    expect(
      builtinRegistry
        .get('notion-read-all')!
        .match(makeRequest({ method: 'POST', path: '/v1/pages' }))
    ).toBe(false);
  });

  it('notion-search matches POST to /v1/search', () => {
    expectSchemaExists('notion-search');
    expect(
      builtinRegistry
        .get('notion-search')!
        .match(makeRequest({ method: 'POST', path: '/v1/search' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('notion-search')!
        .match(makeRequest({ method: 'POST', path: '/v1/pages' }))
    ).toBe(false);
  });
});

describe('builtin schemas: notion-mcp', () => {
  const toolCall = (name: string) => ({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name, arguments: {} },
  });

  const rpc = (method: string) => ({ jsonrpc: '2.0', id: 1, method });

  const mcpRequest = (parsedBody: unknown) =>
    makeRequest({ domain: 'mcp.notion.com', method: 'POST', path: '/mcp', parsedBody });

  it('notion-mcp scope matches mcp.notion.com', () => {
    expectSchemaExists('notion-mcp-api');
    expect(
      builtinRegistry.get('notion-mcp-api')!.match(makeRequest({ domain: 'mcp.notion.com' }))
    ).toBe(true);
  });

  it('notion-mcp scope rejects the regular Notion API domain', () => {
    expect(
      builtinRegistry.get('notion-mcp-api')!.match(makeRequest({ domain: 'api.notion.com' }))
    ).toBe(false);
  });

  it('notion-mcp-session matches the MCP handshake but not tool calls', () => {
    expectSchemaExists('notion-mcp-session');
    const session = builtinRegistry.get('notion-mcp-session')!;
    expect(session.match(mcpRequest(rpc('initialize')))).toBe(true);
    expect(session.match(mcpRequest(rpc('tools/list')))).toBe(true);
    expect(session.match(mcpRequest(toolCall('notion-search')))).toBe(false);
  });

  it('notion-mcp schemas reject requests without a parsed JSON body', () => {
    expect(
      builtinRegistry
        .get('notion-mcp-search')!
        .match(makeRequest({ domain: 'mcp.notion.com', method: 'POST', path: '/mcp' }))
    ).toBe(false);
  });

  it('notion-mcp-search matches only the search tool call', () => {
    expectSchemaExists('notion-mcp-search');
    expect(
      builtinRegistry.get('notion-mcp-search')!.match(mcpRequest(toolCall('notion-search')))
    ).toBe(true);
    expect(
      builtinRegistry.get('notion-mcp-search')!.match(mcpRequest(toolCall('notion-create-pages')))
    ).toBe(false);
  });

  it('notion-mcp-search requires the MCP endpoint path', () => {
    expect(
      builtinRegistry.get('notion-mcp-search')!.match(
        makeRequest({
          method: 'POST',
          path: '/v1/search',
          parsedBody: toolCall('notion-search'),
        })
      )
    ).toBe(false);
  });

  it('notion-mcp-get-users matches both the list and single-user tool calls', () => {
    expectSchemaExists('notion-mcp-get-users');
    const getUsers = builtinRegistry.get('notion-mcp-get-users')!;
    expect(getUsers.match(mcpRequest(toolCall('notion-get-users')))).toBe(true);
    expect(getUsers.match(mcpRequest(toolCall('notion-get-user')))).toBe(true);
    expect(getUsers.match(mcpRequest(toolCall('notion-get-self')))).toBe(false);
  });

  it('notion-mcp-read-all matches read tools and the handshake but not writes', () => {
    expectSchemaExists('notion-mcp-read-all');
    const readAll = builtinRegistry.get('notion-mcp-read-all')!;
    for (const tool of [
      'notion-search',
      'notion-ai-search',
      'notion-fetch',
      'notion-query-data-sources',
      'notion-query-multiple-data-sources',
      'notion-query-database-view',
      'notion-query-meeting-notes',
      'notion-list-recent-pages',
      'notion-list-private-pages',
      'notion-list-favorite-pages',
      'notion-list-shared-pages',
      'notion-get-comments',
      'notion-get-teams',
      'notion-get-users',
      'notion-get-self',
      'notion-get-async-task',
      'notion-search-skills',
      'notion-download-skill',
      'notion-download-attachment',
      'notion-list-agents',
      'notion-search-agents',
      'notion-query-sessions',
      'notion-search-sessions',
      'notion-get-session-status',
      'notion-wait-session',
      'notion-list-session-events',
      'notion-read-session-event',
      'notion-check-mcp-next-steps',
      'notion-show-advanced-analysis-next-steps',
    ]) {
      expect(readAll.match(mcpRequest(toolCall(tool))), `read-all should allow ${tool}`).toBe(true);
    }
    expect(readAll.match(mcpRequest(rpc('initialize')))).toBe(true);
    expect(readAll.match(mcpRequest(toolCall('notion-create-pages')))).toBe(false);
    expect(readAll.match(mcpRequest(toolCall('notion-update-page')))).toBe(false);
    expect(readAll.match(mcpRequest(toolCall('notion-spawn-session')))).toBe(false);
    expect(readAll.match(mcpRequest(toolCall('notion-create-attachment')))).toBe(false);
  });

  it('notion-mcp-write-all matches write tools and the handshake but not reads', () => {
    expectSchemaExists('notion-mcp-write-all');
    const writeAll = builtinRegistry.get('notion-mcp-write-all')!;
    for (const tool of [
      'notion-create-pages',
      'notion-update-page',
      'notion-move-pages',
      'notion-duplicate-page',
      'notion-convert-page-to-skill',
      'notion-create-file-upload',
      'notion-create-attachment',
      'notion-create-database',
      'notion-create-folder',
      'notion-update-folder',
      'notion-update-data-source',
      'notion-create-view',
      'notion-update-view',
      'notion-create-comment',
      'notion-spawn-session',
      'notion-stop-session',
      'notion-send-message-to-session',
    ]) {
      expect(writeAll.match(mcpRequest(toolCall(tool))), `write-all should allow ${tool}`).toBe(
        true
      );
    }
    expect(writeAll.match(mcpRequest(rpc('initialize')))).toBe(true);
    expect(writeAll.match(mcpRequest(toolCall('notion-search')))).toBe(false);
    expect(writeAll.match(mcpRequest(toolCall('notion-fetch')))).toBe(false);
    expect(writeAll.match(mcpRequest(toolCall('notion-list-private-pages')))).toBe(false);
  });

  it('notion-mcp-list-pages matches the undocumented page-listing tools', () => {
    expectSchemaExists('notion-mcp-list-pages');
    const listPages = builtinRegistry.get('notion-mcp-list-pages')!;
    for (const tool of [
      'notion-list-recent-pages',
      'notion-list-private-pages',
      'notion-list-favorite-pages',
      'notion-list-shared-pages',
    ]) {
      expect(listPages.match(mcpRequest(toolCall(tool))), `should allow ${tool}`).toBe(true);
    }
    expect(listPages.match(mcpRequest(toolCall('notion-search')))).toBe(false);
  });

  it('notion-mcp-query-data-sources covers the single and multi data source tools', () => {
    expectSchemaExists('notion-mcp-query-data-sources');
    const query = builtinRegistry.get('notion-mcp-query-data-sources')!;
    expect(query.match(mcpRequest(toolCall('notion-query-data-sources')))).toBe(true);
    expect(query.match(mcpRequest(toolCall('notion-query-multiple-data-sources')))).toBe(true);
    expect(query.match(mcpRequest(toolCall('notion-query-database-view')))).toBe(false);
  });

  it('notion-mcp agent schemas separate reading sessions from driving them', () => {
    expectSchemaExists('notion-mcp-read-agents');
    expectSchemaExists('notion-mcp-write-agents');
    const readAgents = builtinRegistry.get('notion-mcp-read-agents')!;
    const writeAgents = builtinRegistry.get('notion-mcp-write-agents')!;
    expect(readAgents.match(mcpRequest(toolCall('notion-list-agents')))).toBe(true);
    expect(readAgents.match(mcpRequest(toolCall('notion-read-session-event')))).toBe(true);
    expect(readAgents.match(mcpRequest(toolCall('notion-spawn-session')))).toBe(false);
    expect(writeAgents.match(mcpRequest(toolCall('notion-spawn-session')))).toBe(true);
    expect(writeAgents.match(mcpRequest(toolCall('notion-send-message-to-session')))).toBe(true);
    expect(writeAgents.match(mcpRequest(toolCall('notion-get-session-status')))).toBe(false);
  });

  it('notion-mcp attachment schemas separate downloads from uploads', () => {
    expectSchemaExists('notion-mcp-read-attachments');
    expectSchemaExists('notion-mcp-write-attachments');
    const readAttachments = builtinRegistry.get('notion-mcp-read-attachments')!;
    const writeAttachments = builtinRegistry.get('notion-mcp-write-attachments')!;
    expect(readAttachments.match(mcpRequest(toolCall('notion-download-attachment')))).toBe(true);
    expect(readAttachments.match(mcpRequest(toolCall('notion-create-attachment')))).toBe(false);
    expect(writeAttachments.match(mcpRequest(toolCall('notion-create-file-upload')))).toBe(true);
    expect(writeAttachments.match(mcpRequest(toolCall('notion-create-attachment')))).toBe(true);
    expect(writeAttachments.match(mcpRequest(toolCall('notion-download-attachment')))).toBe(false);
  });

  it('notion-mcp single-tool schemas do not match the session handshake', () => {
    for (const schemaName of [
      'notion-mcp-ai-search',
      'notion-mcp-list-pages',
      'notion-mcp-query-meeting-notes',
      'notion-mcp-get-async-task',
      'notion-mcp-read-skills',
      'notion-mcp-next-steps',
      'notion-mcp-convert-page-to-skill',
      'notion-mcp-write-folders',
    ]) {
      expectSchemaExists(schemaName);
      expect(
        builtinRegistry.get(schemaName)!.match(mcpRequest(rpc('initialize'))),
        `${schemaName} should not match the handshake`
      ).toBe(false);
    }
  });
});

describe('builtin schemas: sentry', () => {
  it('sentry scope matches sentry.io', () => {
    expectSchemaExists('sentry-api');
    const request = makeRequest({
      domain: 'sentry.io',
      path: '/api/0/organizations/my-org/issues/',
    });
    expect(builtinRegistry.get('sentry-api')!.match(request)).toBe(true);
  });

  it('sentry scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'sentry.example.com' });
    expect(builtinRegistry.get('sentry-api')!.match(request)).toBe(false);
  });

  it('sentry-read-issues matches GET with issues path', () => {
    expectSchemaExists('sentry-read-issues');
    expect(
      builtinRegistry
        .get('sentry-read-issues')!
        .match(makeRequest({ method: 'GET', path: '/api/0/organizations/my-org/issues/' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('sentry-read-issues')!
        .match(makeRequest({ method: 'GET', path: '/api/0/organizations/my-org/releases/' }))
    ).toBe(false);
  });

  it('sentry-write-projects matches POST to projects path', () => {
    expectSchemaExists('sentry-write-projects');
    expect(
      builtinRegistry
        .get('sentry-write-projects')!
        .match(makeRequest({ method: 'POST', path: '/api/0/teams/my-org/my-team/projects/' }))
    ).toBe(true);
  });
});

describe('builtin schemas: slack', () => {
  function makeSlackRequest(overrides: Partial<DecomposedRequest> = {}): DecomposedRequest {
    return makeRequest({ domain: 'slack.com', ...overrides });
  }

  it('slack scope matches slack.com', () => {
    expectSchemaExists('slack-api');
    const request = makeSlackRequest({
      path: '/api/chat.postMessage',
    });
    expect(builtinRegistry.get('slack-api')!.match(request)).toBe(true);
  });

  it('slack scope rejects unrelated domains', () => {
    const request = makeSlackRequest({ domain: 'slack.example.com' });
    expect(builtinRegistry.get('slack-api')!.match(request)).toBe(false);
  });

  it('slack scope matches files.slack.com, the file-content host', () => {
    expectSchemaExists('slack-api');
    const request = makeSlackRequest({
      domain: 'files.slack.com',
      path: '/files-pri/TEAM123-FILE456/download/image.png',
    });
    expect(builtinRegistry.get('slack-api')!.match(request)).toBe(true);
  });

  it('slack-read-all matches known read methods across all families', () => {
    expectSchemaExists('slack-read-all');
    const readMethods = [
      '/api/chat.getPermalink',
      '/api/chat.scheduledMessages.list',
      '/api/conversations.history',
      '/api/conversations.info',
      '/api/conversations.list',
      '/api/conversations.listConnectInvites',
      '/api/conversations.members',
      '/api/conversations.replies',
      '/api/conversations.requestSharedInvite.list',
      '/api/users.conversations',
      '/api/users.getPresence',
      '/api/users.identity',
      '/api/users.info',
      '/api/users.list',
      '/api/users.lookupByEmail',
      '/api/users.profile.get',
      '/api/files.info',
      '/api/files.list',
      '/api/files.remote.info',
      '/api/files.remote.list',
      '/api/reactions.get',
      '/api/reactions.list',
      '/api/search.all',
      '/api/search.files',
      '/api/search.messages',
      '/api/pins.list',
      '/api/bookmarks.list',
      '/api/reminders.info',
      '/api/reminders.list',
      '/api/auth.test',
      '/api/auth.teams.list',
      '/api/search.modules.messages',
      '/api/client.counts',
      '/api/subscriptions.thread.getView',
      '/api/threads.getView',
    ];
    for (const path of readMethods) {
      expect(
        builtinRegistry.get('slack-read-all')!.match(makeSlackRequest({ path })),
        `Expected slack-read-all to match "${path}"`
      ).toBe(true);
    }
  });

  it('slack-read-all matches file content and thumbnail downloads on files.slack.com only', () => {
    const filePaths = [
      '/files-pri/TEAM123-FILE456/image.png',
      '/files-pri/TEAM123-FILE456/download/image.png',
      '/files-tmb/TEAM123-FILE456-abcdef1234/image_360.png',
    ];
    for (const path of filePaths) {
      expect(
        builtinRegistry
          .get('slack-read-all')!
          .match(makeRequest({ domain: 'files.slack.com', path })),
        `Expected slack-read-all to match "${path}" on files.slack.com`
      ).toBe(true);
      expect(
        builtinRegistry.get('slack-read-all')!.match(makeSlackRequest({ path })),
        `Expected slack-read-all to reject "${path}" on slack.com`
      ).toBe(false);
    }
    expect(
      builtinRegistry
        .get('slack-read-all')!
        .match(makeRequest({ domain: 'files.slack.com', path: '/api/conversations.history' }))
    ).toBe(false);
  });

  it('slack scopes reject unrelated domains even for matching paths', () => {
    expect(
      builtinRegistry
        .get('slack-read-all')!
        .match(makeRequest({ path: '/api/conversations.history' }))
    ).toBe(false);
    expect(
      builtinRegistry.get('slack-chat-write')!.match(makeRequest({ path: '/api/chat.postMessage' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-files-read')!
        .match(makeRequest({ path: '/files-pri/TEAM123-FILE456/download/image.png' }))
    ).toBe(false);
  });

  it('slack-auth-read matches read auth methods but not write', () => {
    expectSchemaExists('slack-auth-read');
    expect(
      builtinRegistry.get('slack-auth-read')!.match(makeSlackRequest({ path: '/api/auth.test' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-auth-read')!
        .match(makeSlackRequest({ path: '/api/auth.teams.list' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-auth-read')!.match(makeSlackRequest({ path: '/api/auth.revoke' }))
    ).toBe(false);
    expect(
      builtinRegistry.get('slack-auth-read')!.match(makeSlackRequest({ path: '/api/auth.testfoo' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-auth-read')!
        .match(makeSlackRequest({ path: '/api/chat.postMessage' }))
    ).toBe(false);
  });

  it('slack-auth-write matches write auth methods but not read', () => {
    expectSchemaExists('slack-auth-write');
    expect(
      builtinRegistry.get('slack-auth-write')!.match(makeSlackRequest({ path: '/api/auth.revoke' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-auth-write')!.match(makeSlackRequest({ path: '/api/auth.test' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-auth-write')!
        .match(makeSlackRequest({ path: '/api/auth.teams.list' }))
    ).toBe(false);
  });

  it('slack-read-all rejects known write methods', () => {
    const writeMethods = [
      '/api/chat.postMessage',
      '/api/chat.delete',
      '/api/conversations.kick',
      '/api/conversations.archive',
      '/api/users.setPresence',
      '/api/files.getUploadURLExternal',
      '/api/files.delete',
      '/api/reactions.add',
      '/api/pins.add',
      '/api/bookmarks.add',
      '/api/reminders.add',
      '/api/auth.revoke',
      '/api/subscriptions.thread.mark',
    ];
    for (const path of writeMethods) {
      expect(
        builtinRegistry.get('slack-read-all')!.match(makeSlackRequest({ path })),
        `Expected slack-read-all to reject "${path}"`
      ).toBe(false);
    }
  });

  it('slack-write-all matches known write methods across all families', () => {
    expectSchemaExists('slack-write-all');
    const writeMethods = [
      '/api/chat.appendStream',
      '/api/chat.delete',
      '/api/chat.deleteScheduledMessage',
      '/api/chat.meMessage',
      '/api/chat.postEphemeral',
      '/api/chat.postMessage',
      '/api/chat.scheduleMessage',
      '/api/chat.startStream',
      '/api/chat.stopStream',
      '/api/chat.unfurl',
      '/api/chat.update',
      '/api/conversations.acceptSharedInvite',
      '/api/conversations.approveSharedInvite',
      '/api/conversations.archive',
      '/api/conversations.canvasCreate',
      '/api/conversations.close',
      '/api/conversations.create',
      '/api/conversations.declineSharedInvite',
      '/api/conversations.externalInvitePermissions.set',
      '/api/conversations.invite',
      '/api/conversations.inviteShared',
      '/api/conversations.join',
      '/api/conversations.kick',
      '/api/conversations.leave',
      '/api/conversations.mark',
      '/api/conversations.open',
      '/api/conversations.rename',
      '/api/conversations.requestSharedInvite.approve',
      '/api/conversations.requestSharedInvite.deny',
      '/api/conversations.setPurpose',
      '/api/conversations.setTopic',
      '/api/conversations.unarchive',
      '/api/users.setPresence',
      '/api/users.profile.set',
      '/api/files.completeUploadExternal',
      '/api/files.delete',
      '/api/files.getUploadURLExternal',
      '/api/files.remote.add',
      '/api/files.remote.remove',
      '/api/files.remote.share',
      '/api/files.remote.update',
      '/api/files.revokePublicURL',
      '/api/files.sharedPublicURL',
      '/api/reactions.add',
      '/api/reactions.remove',
      '/api/pins.add',
      '/api/pins.remove',
      '/api/bookmarks.add',
      '/api/bookmarks.edit',
      '/api/bookmarks.remove',
      '/api/reminders.add',
      '/api/reminders.complete',
      '/api/reminders.delete',
      '/api/auth.revoke',
      '/api/subscriptions.thread.mark',
    ];
    for (const path of writeMethods) {
      expect(
        builtinRegistry.get('slack-write-all')!.match(makeSlackRequest({ path })),
        `Expected slack-write-all to match "${path}"`
      ).toBe(true);
    }
  });

  it('slack-write-all rejects known read methods', () => {
    const readMethods = [
      '/api/chat.getPermalink',
      '/api/conversations.list',
      '/api/conversations.history',
      '/api/users.info',
      '/api/users.list',
      '/api/files.info',
      '/api/reactions.list',
      '/api/search.messages',
      '/api/pins.list',
      '/api/bookmarks.list',
      '/api/reminders.list',
      '/api/search.modules.messages',
      '/api/client.counts',
      '/api/subscriptions.thread.getView',
      '/api/threads.getView',
    ];
    for (const path of readMethods) {
      expect(
        builtinRegistry.get('slack-write-all')!.match(makeSlackRequest({ path })),
        `Expected slack-write-all to reject "${path}"`
      ).toBe(false);
    }
  });

  it('slack-chat-read matches read chat methods but not write', () => {
    expectSchemaExists('slack-chat-read');
    expect(
      builtinRegistry
        .get('slack-chat-read')!
        .match(makeSlackRequest({ path: '/api/chat.getPermalink' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-chat-read')!
        .match(makeSlackRequest({ path: '/api/chat.scheduledMessages.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-chat-read')!
        .match(makeSlackRequest({ path: '/api/chat.postMessage' }))
    ).toBe(false);
    expect(
      builtinRegistry.get('slack-chat-read')!.match(makeSlackRequest({ path: '/api/chat.delete' }))
    ).toBe(false);
  });

  it('slack-chat-write matches write chat methods but not read', () => {
    expectSchemaExists('slack-chat-write');
    expect(
      builtinRegistry
        .get('slack-chat-write')!
        .match(makeSlackRequest({ path: '/api/chat.postMessage' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-chat-write')!.match(makeSlackRequest({ path: '/api/chat.delete' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-chat-write')!.match(makeSlackRequest({ path: '/api/chat.update' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-chat-write')!
        .match(makeSlackRequest({ path: '/api/chat.appendStream' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-chat-write')!
        .match(makeSlackRequest({ path: '/api/chat.startStream' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-chat-write')!
        .match(makeSlackRequest({ path: '/api/chat.stopStream' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-chat-write')!
        .match(makeSlackRequest({ path: '/api/chat.getPermalink' }))
    ).toBe(false);
  });

  it('slack-conversations-read matches read conversation methods but not write', () => {
    expectSchemaExists('slack-conversations-read');
    expect(
      builtinRegistry
        .get('slack-conversations-read')!
        .match(makeSlackRequest({ path: '/api/conversations.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-read')!
        .match(makeSlackRequest({ path: '/api/conversations.history' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-read')!
        .match(makeSlackRequest({ path: '/api/conversations.listConnectInvites' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-read')!
        .match(makeSlackRequest({ path: '/api/conversations.requestSharedInvite.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-read')!
        .match(makeSlackRequest({ path: '/api/conversations.kick' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-conversations-read')!
        .match(makeSlackRequest({ path: '/api/conversations.archive' }))
    ).toBe(false);
  });

  it('slack-conversations-write matches write conversation methods but not read', () => {
    expectSchemaExists('slack-conversations-write');
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.kick' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.archive' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.create' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.acceptSharedInvite' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.canvasCreate' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.inviteShared' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.externalInvitePermissions.set' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.requestSharedInvite.approve' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.requestSharedInvite.deny' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.list' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-conversations-write')!
        .match(makeSlackRequest({ path: '/api/conversations.history' }))
    ).toBe(false);
  });

  it('slack-users-read matches read user methods but not write', () => {
    expectSchemaExists('slack-users-read');
    expect(
      builtinRegistry.get('slack-users-read')!.match(makeSlackRequest({ path: '/api/users.list' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-users-read')!.match(makeSlackRequest({ path: '/api/users.info' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-users-read')!
        .match(makeSlackRequest({ path: '/api/users.profile.get' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-users-read')!
        .match(makeSlackRequest({ path: '/api/users.setPresence' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-users-read')!
        .match(makeSlackRequest({ path: '/api/users.profile.set' }))
    ).toBe(false);
  });

  it('slack-users-write matches write user methods but not read', () => {
    expectSchemaExists('slack-users-write');
    expect(
      builtinRegistry
        .get('slack-users-write')!
        .match(makeSlackRequest({ path: '/api/users.setPresence' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-users-write')!
        .match(makeSlackRequest({ path: '/api/users.profile.set' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-users-write')!.match(makeSlackRequest({ path: '/api/users.list' }))
    ).toBe(false);
  });

  it('slack-files-read matches read file methods but not write', () => {
    expectSchemaExists('slack-files-read');
    expect(
      builtinRegistry.get('slack-files-read')!.match(makeSlackRequest({ path: '/api/files.info' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-files-read')!.match(makeSlackRequest({ path: '/api/files.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-files-read')!
        .match(makeSlackRequest({ path: '/api/files.remote.info' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-files-read')!
        .match(makeSlackRequest({ path: '/api/files.getUploadURLExternal' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-files-read')!
        .match(makeSlackRequest({ path: '/api/files.delete' }))
    ).toBe(false);
  });

  it('slack-files-read matches file content and thumbnail downloads on files.slack.com only', () => {
    expectSchemaExists('slack-files-read');
    const filesDomain = 'files.slack.com';
    expect(
      builtinRegistry
        .get('slack-files-read')!
        .match(makeRequest({ domain: filesDomain, path: '/files-pri/TEAM123-FILE456/image.png' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-files-read')!.match(
        makeRequest({
          domain: filesDomain,
          path: '/files-pri/TEAM123-FILE456/download/image.png',
        })
      )
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-files-read')!.match(
        makeRequest({
          domain: filesDomain,
          path: '/files-tmb/TEAM123-FILE456-abcdef1234/image_360.png',
        })
      )
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-files-read')!
        .match(makeRequest({ domain: filesDomain, path: '/api/files.info' }))
    ).toBe(false);
  });

  it('slack-files-write matches write file methods but not read', () => {
    expectSchemaExists('slack-files-write');
    expect(
      builtinRegistry
        .get('slack-files-write')!
        .match(makeSlackRequest({ path: '/api/files.getUploadURLExternal' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-files-write')!
        .match(makeSlackRequest({ path: '/api/files.completeUploadExternal' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-files-write')!
        .match(makeSlackRequest({ path: '/api/files.delete' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-files-write')!
        .match(makeSlackRequest({ path: '/api/files.remote.remove' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-files-write')!.match(makeSlackRequest({ path: '/api/files.info' }))
    ).toBe(false);
    expect(
      builtinRegistry.get('slack-files-write')!.match(makeSlackRequest({ path: '/api/files.list' }))
    ).toBe(false);
  });

  it('slack-reactions-read matches read reaction methods but not write', () => {
    expectSchemaExists('slack-reactions-read');
    expect(
      builtinRegistry
        .get('slack-reactions-read')!
        .match(makeSlackRequest({ path: '/api/reactions.get' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reactions-read')!
        .match(makeSlackRequest({ path: '/api/reactions.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reactions-read')!
        .match(makeSlackRequest({ path: '/api/reactions.add' }))
    ).toBe(false);
  });

  it('slack-reactions-write matches write reaction methods but not read', () => {
    expectSchemaExists('slack-reactions-write');
    expect(
      builtinRegistry
        .get('slack-reactions-write')!
        .match(makeSlackRequest({ path: '/api/reactions.add' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reactions-write')!
        .match(makeSlackRequest({ path: '/api/reactions.remove' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reactions-write')!
        .match(makeSlackRequest({ path: '/api/reactions.get' }))
    ).toBe(false);
  });

  it('slack-search matches search methods', () => {
    expectSchemaExists('slack-search');
    expect(
      builtinRegistry.get('slack-search')!.match(makeSlackRequest({ path: '/api/search.messages' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-search')!.match(makeSlackRequest({ path: '/api/search.files' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-search')!.match(makeSlackRequest({ path: '/api/search.all' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-search')!
        .match(makeSlackRequest({ path: '/api/search.modules.messages' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-search')!
        .match(makeSlackRequest({ path: '/api/chat.postMessage' }))
    ).toBe(false);
  });

  it('slack-pins-read matches pins.list but not pins.add', () => {
    expectSchemaExists('slack-pins-read');
    expect(
      builtinRegistry.get('slack-pins-read')!.match(makeSlackRequest({ path: '/api/pins.list' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-pins-read')!.match(makeSlackRequest({ path: '/api/pins.add' }))
    ).toBe(false);
  });

  it('slack-pins-write matches pins.add and pins.remove but not pins.list', () => {
    expectSchemaExists('slack-pins-write');
    expect(
      builtinRegistry.get('slack-pins-write')!.match(makeSlackRequest({ path: '/api/pins.add' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-pins-write')!.match(makeSlackRequest({ path: '/api/pins.remove' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('slack-pins-write')!.match(makeSlackRequest({ path: '/api/pins.list' }))
    ).toBe(false);
  });

  it('slack-bookmarks-read matches bookmarks.list but not bookmarks.add', () => {
    expectSchemaExists('slack-bookmarks-read');
    expect(
      builtinRegistry
        .get('slack-bookmarks-read')!
        .match(makeSlackRequest({ path: '/api/bookmarks.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-bookmarks-read')!
        .match(makeSlackRequest({ path: '/api/bookmarks.add' }))
    ).toBe(false);
  });

  it('slack-bookmarks-write matches bookmarks.add and bookmarks.edit but not bookmarks.list', () => {
    expectSchemaExists('slack-bookmarks-write');
    expect(
      builtinRegistry
        .get('slack-bookmarks-write')!
        .match(makeSlackRequest({ path: '/api/bookmarks.add' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-bookmarks-write')!
        .match(makeSlackRequest({ path: '/api/bookmarks.edit' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-bookmarks-write')!
        .match(makeSlackRequest({ path: '/api/bookmarks.list' }))
    ).toBe(false);
  });

  it('slack-reminders-read matches reminders.info and reminders.list but not reminders.add', () => {
    expectSchemaExists('slack-reminders-read');
    expect(
      builtinRegistry
        .get('slack-reminders-read')!
        .match(makeSlackRequest({ path: '/api/reminders.info' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reminders-read')!
        .match(makeSlackRequest({ path: '/api/reminders.list' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reminders-read')!
        .match(makeSlackRequest({ path: '/api/reminders.add' }))
    ).toBe(false);
  });

  it('slack-reminders-write matches reminders.add and reminders.delete but not reminders.list', () => {
    expectSchemaExists('slack-reminders-write');
    expect(
      builtinRegistry
        .get('slack-reminders-write')!
        .match(makeSlackRequest({ path: '/api/reminders.add' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reminders-write')!
        .match(makeSlackRequest({ path: '/api/reminders.delete' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('slack-reminders-write')!
        .match(makeSlackRequest({ path: '/api/reminders.list' }))
    ).toBe(false);
  });

  const slackReadPermissionsByMethod: Record<string, string> = {
    '/api/api.test': 'slack-auth-read',
    '/api/team.info': 'slack-auth-read',
    '/api/team.profile.get': 'slack-auth-read',
    '/api/bots.info': 'slack-auth-read',
    '/api/drafts.list': 'slack-chat-read',
    '/api/client.counts': 'slack-conversations-read',
    '/api/client.userBoot': 'slack-conversations-read',
    '/api/client.init': 'slack-conversations-read',
    '/api/client.dms': 'slack-conversations-read',
    '/api/client.shouldReload': 'slack-conversations-read',
    '/api/conversations.view': 'slack-conversations-read',
    '/api/conversations.genericInfo': 'slack-conversations-read',
    '/api/conversations.listPrefs': 'slack-conversations-read',
    '/api/threads.getView': 'slack-conversations-read',
    '/api/subscriptions.thread.getView': 'slack-conversations-read',
    '/api/users.prefs.get': 'slack-users-read',
    '/api/users.counts': 'slack-users-read',
    '/api/users.channelSections.list': 'slack-users-read',
    '/api/users.priority.list': 'slack-users-read',
    '/api/usergroups.list': 'slack-users-read',
    '/api/usergroups.users.list': 'slack-users-read',
    '/api/dnd.info': 'slack-users-read',
    '/api/dnd.teamInfo': 'slack-users-read',
    '/api/canvases.sections.lookup': 'slack-files-read',
    '/api/emoji.list': 'slack-reactions-read',
    '/api/search.modules.channels': 'slack-search',
    '/api/search.modules.people': 'slack-search',
    '/api/search.inline': 'slack-search',
    '/api/search.autocomplete': 'slack-search',
    '/api/saved.list': 'slack-later-read',
    '/api/stars.list': 'slack-later-read',
    '/api/reminders.list': 'slack-later-read',
  };

  const slackWritePermissionsByMethod: Record<string, string> = {
    '/api/chat.command': 'slack-chat-write',
    '/api/drafts.create': 'slack-chat-write',
    '/api/drafts.update': 'slack-chat-write',
    '/api/drafts.delete': 'slack-chat-write',
    '/api/conversations.canvases.create': 'slack-conversations-write',
    '/api/subscriptions.thread.mark': 'slack-conversations-write',
    '/api/subscriptions.thread.add': 'slack-conversations-write',
    '/api/subscriptions.thread.remove': 'slack-conversations-write',
    '/api/users.prefs.set': 'slack-users-write',
    '/api/users.setActive': 'slack-users-write',
    '/api/users.setPhoto': 'slack-users-write',
    '/api/usergroups.create': 'slack-users-write',
    '/api/usergroups.users.update': 'slack-users-write',
    '/api/dnd.setSnooze': 'slack-users-write',
    '/api/dnd.endDnd': 'slack-users-write',
    '/api/files.edit': 'slack-files-write',
    '/api/files.share': 'slack-files-write',
    '/api/files.upload': 'slack-files-write',
    '/api/canvases.create': 'slack-files-write',
    '/api/canvases.access.set': 'slack-files-write',
    '/api/saved.add': 'slack-later-write',
    '/api/saved.delete': 'slack-later-write',
    '/api/saved.update': 'slack-later-write',
    '/api/saved.clearCompleted': 'slack-later-write',
    '/api/stars.add': 'slack-later-write',
    '/api/reminders.add': 'slack-later-write',
  };

  it('private and newly added read methods are covered by their cluster and by slack-read-all', () => {
    for (const [path, permission] of Object.entries(slackReadPermissionsByMethod)) {
      expectSchemaExists(permission);
      const request = makeSlackRequest({ path });
      expect(
        builtinRegistry.get(permission)!.match(request),
        `Expected ${permission} to match "${path}"`
      ).toBe(true);
      expect(
        builtinRegistry.get('slack-read-all')!.match(request),
        `Expected slack-read-all to match "${path}"`
      ).toBe(true);
      expect(
        builtinRegistry.get('slack-write-all')!.match(request),
        `Expected slack-write-all to reject "${path}"`
      ).toBe(false);
    }
  });

  it('private and newly added write methods are covered by their cluster and by slack-write-all', () => {
    for (const [path, permission] of Object.entries(slackWritePermissionsByMethod)) {
      expectSchemaExists(permission);
      const request = makeSlackRequest({ path });
      expect(
        builtinRegistry.get(permission)!.match(request),
        `Expected ${permission} to match "${path}"`
      ).toBe(true);
      expect(
        builtinRegistry.get('slack-write-all')!.match(request),
        `Expected slack-write-all to match "${path}"`
      ).toBe(true);
      expect(
        builtinRegistry.get('slack-read-all')!.match(request),
        `Expected slack-read-all to reject "${path}"`
      ).toBe(false);
    }
  });

  it('slack-read-all and slack-write-all are exactly the union of the fine-grained clusters', () => {
    const readPermissions = Object.keys(getAllBuiltinSchemas()).filter(
      (name) =>
        name.startsWith('slack-') &&
        !name.endsWith('-all') &&
        !name.endsWith('-write') &&
        name !== 'slack-api'
    );
    const writePermissions = Object.keys(getAllBuiltinSchemas()).filter(
      (name) => name.startsWith('slack-') && name.endsWith('-write') && !name.endsWith('-all')
    );
    expect(readPermissions.length).toBeGreaterThan(5);
    expect(writePermissions.length).toBeGreaterThan(5);

    const probes = [
      ...Object.keys(slackReadPermissionsByMethod),
      ...Object.keys(slackWritePermissionsByMethod),
      '/api/chat.postMessage',
      '/api/conversations.history',
      '/api/users.info',
      '/api/files.delete',
      '/api/pins.add',
      '/api/bookmarks.list',
      '/api/auth.revoke',
      '/api/channels.delete',
      '/api/users.admin.invite',
      '/api/unknown.method',
      '/not-an-api-path',
    ].map((path) => makeSlackRequest({ path }));
    probes.push(
      makeRequest({ domain: 'files.slack.com', path: '/files-pri/T1-F1/image.png' }),
      makeRequest({ domain: 'edgeapi.slack.com', path: '/cache/T1/users/search' }),
      makeRequest({ domain: 'edgeapi.slack.com', path: '/cache/T1/channels/membership' }),
      makeRequest({ domain: 'edgeapi.slack.com', path: '/cache/T1/unknown/thing' })
    );

    for (const request of probes) {
      const matchedByReadCluster = readPermissions.some((name) =>
        builtinRegistry.get(name)!.match(request)
      );
      const matchedByWriteCluster = writePermissions.some((name) =>
        builtinRegistry.get(name)!.match(request)
      );
      const label = `${request.domain}${request.path}`;
      expect(
        builtinRegistry.get('slack-read-all')!.match(request),
        `slack-read-all drifted from its clusters for "${label}"`
      ).toBe(matchedByReadCluster);
      expect(
        builtinRegistry.get('slack-write-all')!.match(request),
        `slack-write-all drifted from its clusters for "${label}"`
      ).toBe(matchedByWriteCluster);
      expect(
        matchedByReadCluster && matchedByWriteCluster,
        `"${label}" is matched by both a read and a write cluster`
      ).toBe(false);
    }
  });

  it('destructive admin methods are not covered by any slack permission', () => {
    const slackPermissions = Object.keys(getAllBuiltinSchemas()).filter(
      (name) => name.startsWith('slack-') && name !== 'slack-api'
    );
    for (const path of [
      '/api/channels.delete',
      '/api/conversations.delete',
      '/api/users.admin.invite',
      '/api/users.admin.setInactive',
    ]) {
      for (const name of slackPermissions) {
        expect(
          builtinRegistry.get(name)!.match(makeSlackRequest({ path })),
          `Expected ${name} to reject "${path}"`
        ).toBe(false);
      }
    }
  });

  it('slack-later-read and slack-later-write are supersets of the reminders permissions', () => {
    expectSchemaExists('slack-later-read');
    expectSchemaExists('slack-later-write');
    for (const path of ['/api/reminders.info', '/api/reminders.list', '/api/saved.list']) {
      expect(builtinRegistry.get('slack-later-read')!.match(makeSlackRequest({ path }))).toBe(true);
      expect(builtinRegistry.get('slack-later-write')!.match(makeSlackRequest({ path }))).toBe(
        false
      );
    }
    for (const path of ['/api/reminders.add', '/api/saved.add', '/api/saved.update']) {
      expect(builtinRegistry.get('slack-later-write')!.match(makeSlackRequest({ path }))).toBe(
        true
      );
      expect(builtinRegistry.get('slack-later-read')!.match(makeSlackRequest({ path }))).toBe(
        false
      );
    }
    expect(
      builtinRegistry
        .get('slack-reminders-read')!
        .match(makeSlackRequest({ path: '/api/saved.list' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('slack-reminders-write')!
        .match(makeSlackRequest({ path: '/api/saved.add' }))
    ).toBe(false);
  });

  it('slack permissions accept workspace subdomains as API hosts', () => {
    for (const domain of ['slack.com', 'my-team.slack.com', 'my-team.enterprise.slack.com']) {
      expect(builtinRegistry.get('slack-api')!.match(makeRequest({ domain }))).toBe(true);
      expect(
        builtinRegistry
          .get('slack-conversations-read')!
          .match(makeRequest({ domain, path: '/api/conversations.history' })),
        `Expected slack-conversations-read to match on ${domain}`
      ).toBe(true);
      expect(
        builtinRegistry
          .get('slack-chat-write')!
          .match(makeRequest({ domain, path: '/api/chat.postMessage' })),
        `Expected slack-chat-write to match on ${domain}`
      ).toBe(true);
    }
    for (const domain of ['slack.com.example.com', 'notslack.com', 'slack.company.com']) {
      expect(builtinRegistry.get('slack-api')!.match(makeRequest({ domain }))).toBe(false);
      expect(
        builtinRegistry
          .get('slack-read-all')!
          .match(makeRequest({ domain, path: '/api/conversations.history' }))
      ).toBe(false);
    }
  });

  it('API methods are not accepted on the file-storage or edge hosts', () => {
    for (const domain of ['files.slack.com', 'edgeapi.slack.com']) {
      expect(
        builtinRegistry
          .get('slack-read-all')!
          .match(makeRequest({ domain, path: '/api/conversations.history' }))
      ).toBe(false);
      expect(
        builtinRegistry
          .get('slack-write-all')!
          .match(makeRequest({ domain, path: '/api/chat.postMessage' }))
      ).toBe(false);
    }
  });

  it('edge cache lookups are covered by the matching read clusters', () => {
    const edgePermissionsByPath: Record<string, string> = {
      '/cache/T0123/users/info': 'slack-users-read',
      '/cache/T0123/users/list': 'slack-users-read',
      '/cache/T0123/users/search': 'slack-users-read',
      '/cache/T0123/users/counts': 'slack-users-read',
      '/cache/E0123/channels/info': 'slack-conversations-read',
      '/cache/E0123/channels/search': 'slack-conversations-read',
      '/cache/E0123/channels/membership': 'slack-conversations-read',
      '/cache/E0123/huddles/info': 'slack-conversations-read',
      '/cache/E0123/emojis/info': 'slack-reactions-read',
      '/cache/E0123/permissions/info': 'slack-auth-read',
    };
    for (const [path, permission] of Object.entries(edgePermissionsByPath)) {
      const request = makeRequest({ domain: 'edgeapi.slack.com', path });
      expect(builtinRegistry.get('slack-api')!.match(request)).toBe(true);
      expect(
        builtinRegistry.get(permission)!.match(request),
        `Expected ${permission} to match "${path}" on edgeapi.slack.com`
      ).toBe(true);
      expect(builtinRegistry.get('slack-read-all')!.match(request)).toBe(true);
      expect(builtinRegistry.get('slack-write-all')!.match(request)).toBe(false);
      expect(
        builtinRegistry.get(permission)!.match(makeSlackRequest({ path })),
        `Expected ${permission} to reject "${path}" on slack.com`
      ).toBe(false);
    }
    expect(
      builtinRegistry
        .get('slack-read-all')!
        .match(makeRequest({ domain: 'edgeapi.slack.com', path: '/cache/E0123/users/delete' }))
    ).toBe(false);
  });
});

describe('builtin schemas: stripe', () => {
  it('stripe scope matches api.stripe.com', () => {
    expectSchemaExists('stripe-api');
    const request = makeRequest({
      domain: 'api.stripe.com',
      path: '/v1/charges',
    });
    expect(builtinRegistry.get('stripe-api')!.match(request)).toBe(true);
  });

  it('stripe scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'stripe.example.com' });
    expect(builtinRegistry.get('stripe-api')!.match(request)).toBe(false);
  });

  it('stripe-read-customers matches GET to /v1/customers path', () => {
    expectSchemaExists('stripe-read-customers');
    expect(
      builtinRegistry
        .get('stripe-read-customers')!
        .match(makeRequest({ method: 'GET', path: '/v1/customers' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('stripe-read-customers')!
        .match(makeRequest({ method: 'GET', path: '/v1/products' }))
    ).toBe(false);
  });

  it('stripe-write-payments matches POST to payment_intents path', () => {
    expectSchemaExists('stripe-write-payments');
    expect(
      builtinRegistry
        .get('stripe-write-payments')!
        .match(makeRequest({ method: 'POST', path: '/v1/payment_intents' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('stripe-write-payments')!
        .match(makeRequest({ method: 'POST', path: '/v1/customers' }))
    ).toBe(false);
  });
});

describe('builtin schemas: telegram', () => {
  it('telegram scope matches api.telegram.org', () => {
    expectSchemaExists('telegram-api');
    const request = makeRequest({
      domain: 'api.telegram.org',
      path: '/bot123456:ABC-DEF/sendMessage',
    });
    expect(builtinRegistry.get('telegram-api')!.match(request)).toBe(true);
  });

  it('telegram scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'telegram.example.com' });
    expect(builtinRegistry.get('telegram-api')!.match(request)).toBe(false);
  });

  it('telegram-send-messages matches sendMessage paths', () => {
    expectSchemaExists('telegram-send-messages');
    const request = makeRequest({ path: '/bot123456:ABC-DEF/sendMessage' });
    expect(builtinRegistry.get('telegram-send-messages')!.match(request)).toBe(true);
  });

  it('telegram-updates matches getUpdates path', () => {
    expectSchemaExists('telegram-updates');
    expect(
      builtinRegistry
        .get('telegram-updates')!
        .match(makeRequest({ path: '/bot123456:ABC-DEF/getUpdates' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('telegram-updates')!
        .match(makeRequest({ path: '/bot123456:ABC-DEF/sendMessage' }))
    ).toBe(false);
  });
});

describe('builtin schemas: umami', () => {
  it('umami scope matches the umami API domain', () => {
    expectSchemaExists('umami-api');
    const request = makeRequest({
      domain: 'api.umami.is',
      path: '/api/websites',
    });
    expect(builtinRegistry.get('umami-api')!.match(request)).toBe(true);
  });

  it('umami-read-websites matches cloud /v1/websites path', () => {
    expectSchemaExists('umami-read-websites');
    expect(
      builtinRegistry
        .get('umami-read-websites')!
        .match(makeRequest({ method: 'GET', path: '/v1/websites' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('umami-read-websites')!
        .match(makeRequest({ method: 'GET', path: '/v1/teams' }))
    ).toBe(false);
  });

  it('umami-read-websites matches self-hosted /api/websites path', () => {
    expectSchemaExists('umami-read-websites');
    expect(
      builtinRegistry
        .get('umami-read-websites')!
        .match(makeRequest({ method: 'GET', path: '/api/websites' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('umami-read-websites')!
        .match(makeRequest({ method: 'GET', path: '/api/teams' }))
    ).toBe(false);
  });

  it('umami-write-teams matches both cloud and self-hosted paths', () => {
    expectSchemaExists('umami-write-teams');
    expect(
      builtinRegistry
        .get('umami-write-teams')!
        .match(makeRequest({ method: 'POST', path: '/v1/teams' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('umami-write-teams')!
        .match(makeRequest({ method: 'POST', path: '/api/teams' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('umami-write-teams')!
        .match(makeRequest({ method: 'POST', path: '/api/websites' }))
    ).toBe(false);
  });
});

describe('builtin schemas: yelp', () => {
  it('yelp scope matches api.yelp.com', () => {
    expectSchemaExists('yelp-api');
    const request = makeRequest({
      domain: 'api.yelp.com',
      path: '/v3/businesses/search',
    });
    expect(builtinRegistry.get('yelp-api')!.match(request)).toBe(true);
  });

  it('yelp scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'yelp.example.com' });
    expect(builtinRegistry.get('yelp-api')!.match(request)).toBe(false);
  });

  it('yelp-read-businesses matches GET to /v3/businesses path', () => {
    expectSchemaExists('yelp-read-businesses');
    expect(
      builtinRegistry
        .get('yelp-read-businesses')!
        .match(makeRequest({ method: 'GET', path: '/v3/businesses/search' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('yelp-read-businesses')!
        .match(makeRequest({ method: 'GET', path: '/v3/events' }))
    ).toBe(false);
  });

  it('yelp-autocomplete matches /v3/autocomplete path', () => {
    expectSchemaExists('yelp-autocomplete');
    expect(
      builtinRegistry
        .get('yelp-autocomplete')!
        .match(makeRequest({ method: 'GET', path: '/v3/autocomplete' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('yelp-autocomplete')!
        .match(makeRequest({ method: 'GET', path: '/v3/businesses/search' }))
    ).toBe(false);
  });
});

describe('builtin schemas: zoom', () => {
  it('zoom scope matches api.zoom.us', () => {
    expectSchemaExists('zoom-api');
    const request = makeRequest({
      domain: 'api.zoom.us',
      path: '/v2/users/me/meetings',
    });
    expect(builtinRegistry.get('zoom-api')!.match(request)).toBe(true);
  });

  it('zoom scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'zoom.example.com' });
    expect(builtinRegistry.get('zoom-api')!.match(request)).toBe(false);
  });

  it('zoom-read-meetings matches GET to meetings path', () => {
    expectSchemaExists('zoom-read-meetings');
    expect(
      builtinRegistry
        .get('zoom-read-meetings')!
        .match(makeRequest({ method: 'GET', path: '/v2/meetings/123456' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('zoom-read-meetings')!
        .match(makeRequest({ method: 'GET', path: '/v2/users/me' }))
    ).toBe(false);
  });

  it('zoom-write-recordings matches DELETE to recordings path', () => {
    expectSchemaExists('zoom-write-recordings');
    expect(
      builtinRegistry
        .get('zoom-write-recordings')!
        .match(makeRequest({ method: 'DELETE', path: '/v2/meetings/123456/recordings' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('zoom-write-recordings')!
        .match(makeRequest({ method: 'DELETE', path: '/v2/meetings/123456' }))
    ).toBe(false);
  });
});

describe('builtin schemas: ramp', () => {
  it('ramp scope matches api.ramp.com', () => {
    expectSchemaExists('ramp-api');
    expect(
      builtinRegistry
        .get('ramp-api')!
        .match(makeRequest({ domain: 'api.ramp.com', path: '/developer/v1/transactions' }))
    ).toBe(true);
  });

  it('ramp scope matches only the production host (no sandbox, no unrelated domains)', () => {
    const scope = builtinRegistry.get('ramp-api')!;
    expect(scope.match(makeRequest({ domain: 'api.ramp.com' }))).toBe(true);
    // sandbox support was dropped -- production only
    expect(scope.match(makeRequest({ domain: 'demo-api.ramp.com' }))).toBe(false);
    expect(scope.match(makeRequest({ domain: 'ramp.com' }))).toBe(false);
    expect(scope.match(makeRequest({ domain: 'evil-api.ramp.com' }))).toBe(false);
  });

  it('ramp covers the agent-tools resource surface (read/write split where applicable)', () => {
    for (const name of [
      'ramp-read-bills',
      'ramp-read-cards',
      'ramp-write-cards',
      'ramp-read-transactions',
      'ramp-write-transactions',
      'ramp-read-vendors',
      'ramp-write-vendors',
      'ramp-read-limits',
      'ramp-write-limits',
      'ramp-read-treasury',
      'ramp-read-memos',
      'ramp-write-x402',
    ]) {
      expectSchemaExists(name);
    }
    // read-only capabilities expose no write counterpart
    expect(builtinRegistry.get('ramp-write-treasury')).toBeUndefined();
    expect(builtinRegistry.get('ramp-write-bills')).toBeUndefined();
    expect(builtinRegistry.get('ramp-write-memos')).toBeUndefined();
    // schemas from the old standard-REST design are gone
    expect(builtinRegistry.get('ramp-read-card-programs')).toBeUndefined();
    expect(builtinRegistry.get('ramp-write-users')).toBeUndefined();
  });

  it('reads are POST agent-tools calls (with a rationale body), not GET', () => {
    // list-cards is gated by limits:read on Ramp's side, so it lives under ramp-read-limits
    expect(
      builtinRegistry
        .get('ramp-read-limits')!
        .match(makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/list-cards' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('ramp-read-bills')!
        .match(makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/get-bill-details' }))
    ).toBe(true);
    // ...and NOT under ramp-read-cards (which is the agent-card creds/funds tools)
    expect(
      builtinRegistry
        .get('ramp-read-cards')!
        .match(makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/list-cards' }))
    ).toBe(false);
  });

  it('ramp-write-cards matches a card mutation but not a card read tool', () => {
    const writeCards = builtinRegistry.get('ramp-write-cards')!;
    expect(
      writeCards.match(
        makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/activate-card' })
      )
    ).toBe(true);
    expect(
      writeCards.match(
        makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/get-agent-card-creds' })
      )
    ).toBe(false);
  });

  it('ramp-read-all matches reads (incl. POST agent-tools) but never writes', () => {
    const readAll = builtinRegistry.get('ramp-read-all')!;
    expect(
      readAll.match(
        makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/get-bill-details' })
      )
    ).toBe(true);
    expect(
      readAll.match(
        makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/activate-card' })
      )
    ).toBe(false);
  });

  it('ramp-write-all matches writes but never reads', () => {
    const writeAll = builtinRegistry.get('ramp-write-all')!;
    expect(
      writeAll.match(
        makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/activate-card' })
      )
    ).toBe(true);
    expect(
      writeAll.match(
        makeRequest({ method: 'POST', path: '/developer/v1/agent-tools/get-bill-details' })
      )
    ).toBe(false);
  });

  it('standard-REST permissions and paths are gone (agent-tools only)', () => {
    // The regular Ramp REST API is out of scope for agent keys, so those
    // permissions were dropped entirely.
    expect(builtinRegistry.get('ramp-read-applications')).toBeUndefined();
    expect(builtinRegistry.get('ramp-write-applications')).toBeUndefined();
    expect(builtinRegistry.get('ramp-read-bank-accounts')).toBeUndefined();
    expect(builtinRegistry.get('ramp-read-agent-account-numbers')).toBeUndefined();
    // ...and the catch-all read/write scopes no longer match standard-REST paths.
    expect(
      builtinRegistry
        .get('ramp-read-all')!
        .match(makeRequest({ method: 'GET', path: '/developer/v1/applications/documents' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('ramp-read-all')!
        .match(makeRequest({ method: 'GET', path: '/developer/v1/bank-accounts' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('ramp-write-all')!
        .match(makeRequest({ method: 'PATCH', path: '/developer/v1/applications' }))
    ).toBe(false);
  });

  it('ramp resource scopes tolerate a future API version', () => {
    expect(
      builtinRegistry
        .get('ramp-read-bills')!
        .match(makeRequest({ method: 'POST', path: '/developer/v2/agent-tools/get-bill-details' }))
    ).toBe(true);
  });
});

describe('builtin schemas: todoist', () => {
  it('todoist scope matches api.todoist.com', () => {
    expectSchemaExists('todoist-api');
    expect(
      builtinRegistry
        .get('todoist-api')!
        .match(makeRequest({ domain: 'api.todoist.com', path: '/api/v1/projects' }))
    ).toBe(true);
  });

  it('todoist scope rejects unrelated domains', () => {
    expect(
      builtinRegistry.get('todoist-api')!.match(makeRequest({ domain: 'todoist.example.com' }))
    ).toBe(false);
  });

  it('todoist-read-projects matches GET to projects, including collaborators', () => {
    expectSchemaExists('todoist-read-projects');
    expect(
      builtinRegistry
        .get('todoist-read-projects')!
        .match(makeRequest({ method: 'GET', path: '/api/v1/projects/123/collaborators' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('todoist-read-projects')!
        .match(makeRequest({ method: 'GET', path: '/api/v1/tasks' }))
    ).toBe(false);
  });

  it('todoist-read-projects also matches the legacy /rest/v2 prefix', () => {
    expect(
      builtinRegistry
        .get('todoist-read-projects')!
        .match(makeRequest({ method: 'GET', path: '/rest/v2/projects' }))
    ).toBe(true);
  });

  it('todoist-write-tasks covers create, update, and delete but not completion', () => {
    expectSchemaExists('todoist-write-tasks');
    const writeTasks = builtinRegistry.get('todoist-write-tasks')!;
    expect(writeTasks.match(makeRequest({ method: 'POST', path: '/api/v1/tasks' }))).toBe(true);
    expect(writeTasks.match(makeRequest({ method: 'POST', path: '/api/v1/tasks/123' }))).toBe(true);
    expect(writeTasks.match(makeRequest({ method: 'POST', path: '/api/v1/tasks/quick_add' }))).toBe(
      true
    );
    expect(writeTasks.match(makeRequest({ method: 'DELETE', path: '/api/v1/tasks/123' }))).toBe(
      true
    );
    expect(writeTasks.match(makeRequest({ method: 'POST', path: '/api/v1/tasks/123/close' }))).toBe(
      false
    );
  });

  it('todoist-complete-tasks matches only close, reopen, and move', () => {
    expectSchemaExists('todoist-complete-tasks');
    const complete = builtinRegistry.get('todoist-complete-tasks')!;
    expect(complete.match(makeRequest({ method: 'POST', path: '/api/v1/tasks/123/close' }))).toBe(
      true
    );
    expect(complete.match(makeRequest({ method: 'POST', path: '/api/v1/tasks/123/move' }))).toBe(
      true
    );
    expect(complete.match(makeRequest({ method: 'POST', path: '/api/v1/tasks/123' }))).toBe(false);
  });

  it('todoist-read-labels covers shared labels', () => {
    expectSchemaExists('todoist-read-labels');
    expect(
      builtinRegistry
        .get('todoist-read-labels')!
        .match(makeRequest({ method: 'GET', path: '/api/v1/labels/shared' }))
    ).toBe(true);
  });

  it('todoist-sync matches POST to the sync endpoint only', () => {
    expectSchemaExists('todoist-sync');
    expect(
      builtinRegistry
        .get('todoist-sync')!
        .match(makeRequest({ method: 'POST', path: '/api/v1/sync' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('todoist-sync')!
        .match(makeRequest({ method: 'GET', path: '/api/v1/sync' }))
    ).toBe(false);
  });
});

describe('builtin schemas: ngrok', () => {
  it('ngrok scope matches api.ngrok.com', () => {
    expectSchemaExists('ngrok-api');
    const request = makeRequest({ domain: 'api.ngrok.com', path: '/api_keys' });
    expect(builtinRegistry.get('ngrok-api')!.match(request)).toBe(true);
  });

  it('ngrok scope rejects unrelated domains', () => {
    const request = makeRequest({ domain: 'ngrok.example.com' });
    expect(builtinRegistry.get('ngrok-api')!.match(request)).toBe(false);
  });

  it('ngrok-read-all matches GET requests', () => {
    expectSchemaExists('ngrok-read-all');
    expect(builtinRegistry.get('ngrok-read-all')!.match(makeRequest({ method: 'GET' }))).toBe(true);
    expect(builtinRegistry.get('ngrok-read-all')!.match(makeRequest({ method: 'POST' }))).toBe(
      false
    );
  });

  it('ngrok-write-all matches mutating methods but rejects GET', () => {
    expectSchemaExists('ngrok-write-all');
    const writeAll = builtinRegistry.get('ngrok-write-all')!;
    expect(writeAll.match(makeRequest({ method: 'POST' }))).toBe(true);
    expect(writeAll.match(makeRequest({ method: 'DELETE' }))).toBe(true);
    expect(writeAll.match(makeRequest({ method: 'GET' }))).toBe(false);
  });

  it('ngrok-write-all covers state-changing action endpoints (POST restart/stop)', () => {
    const writeAll = builtinRegistry.get('ngrok-write-all')!;
    expect(
      writeAll.match(makeRequest({ method: 'POST', path: '/tunnel_sessions/ts_123/restart' }))
    ).toBe(true);
    expect(
      writeAll.match(makeRequest({ method: 'POST', path: '/tunnel_sessions/ts_123/stop' }))
    ).toBe(true);
  });

  it('ngrok-write-credentials mints/updates/deletes tunnel authtokens but not other writes', () => {
    expectSchemaExists('ngrok-write-credentials');
    const writeCreds = builtinRegistry.get('ngrok-write-credentials')!;
    expect(writeCreds.match(makeRequest({ method: 'POST', path: '/credentials' }))).toBe(true);
    expect(writeCreds.match(makeRequest({ method: 'DELETE', path: '/credentials/cr_123' }))).toBe(
      true
    );
    expect(writeCreds.match(makeRequest({ method: 'GET', path: '/credentials' }))).toBe(false);
    expect(writeCreds.match(makeRequest({ method: 'POST', path: '/endpoints' }))).toBe(false);
  });

  it('ngrok-read-credentials lists/inspects authtokens (GET only)', () => {
    expectSchemaExists('ngrok-read-credentials');
    const readCreds = builtinRegistry.get('ngrok-read-credentials')!;
    expect(readCreds.match(makeRequest({ method: 'GET', path: '/credentials/cr_123' }))).toBe(true);
    expect(readCreds.match(makeRequest({ method: 'POST', path: '/credentials' }))).toBe(false);
  });

  it('ngrok credentials scopes do not leak to /ssh_credentials (^-anchor)', () => {
    // /ssh_credentials is a distinct ngrok resource whose name contains
    // "credentials"; the ^-anchored path pattern must not match it.
    const readCreds = builtinRegistry.get('ngrok-read-credentials')!;
    const writeCreds = builtinRegistry.get('ngrok-write-credentials')!;
    expect(readCreds.match(makeRequest({ method: 'GET', path: '/ssh_credentials' }))).toBe(false);
    expect(writeCreds.match(makeRequest({ method: 'POST', path: '/ssh_credentials' }))).toBe(false);
  });
});

describe('builtin schemas: huggingface', () => {
  const scope = () => builtinRegistry.get('huggingface-api')!;

  it('huggingface-api matches the Hub API, the hf.co alias, and repository files', () => {
    expectSchemaExists('huggingface-api');
    expect(scope().match(makeRequest({ domain: 'huggingface.co', path: '/api/whoami-v2' }))).toBe(
      true
    );
    expect(scope().match(makeRequest({ domain: 'hf.co', path: '/api/models/gpt2' }))).toBe(true);
    expect(
      scope().match(
        makeRequest({ domain: 'huggingface.co', path: '/gpt2/resolve/main/config.json' })
      )
    ).toBe(true);
    expect(
      scope().match(
        makeRequest({
          domain: 'huggingface.co',
          path: '/datasets/stanfordnlp/imdb/resolve/main/README.md',
        })
      )
    ).toBe(true);
    expect(
      scope().match(
        makeRequest({ domain: 'huggingface.co', path: '/openai-community/gpt2.git/info/refs' })
      )
    ).toBe(true);
  });

  it('huggingface-api covers the router, the storage hosts downloads redirect to, and the dataset viewer', () => {
    expect(
      scope().match(makeRequest({ domain: 'router.huggingface.co', path: '/v1/chat/completions' }))
    ).toBe(true);
    for (const domain of [
      'us.aws.cdn.hf.co',
      'cdn-lfs-us-1.hf.co',
      'cas-bridge.xethub.hf.co',
      'transfer.xethub.hf.co',
    ]) {
      expect(scope().match(makeRequest({ domain, path: '/xet-bridge-us/abc123' }))).toBe(true);
    }
    expect(
      scope().match(makeRequest({ domain: 'datasets-server.huggingface.co', path: '/splits' }))
    ).toBe(true);
  });

  it('huggingface-api rejects unrelated domains and the non-API parts of huggingface.co', () => {
    expect(scope().match(makeRequest({ domain: 'huggingface.example.com' }))).toBe(false);
    for (const path of ['/', '/mcp', '/oauth/token', '/settings/tokens']) {
      expect(scope().match(makeRequest({ domain: 'huggingface.co', path }))).toBe(false);
    }
    expect(scope().match(makeRequest({ domain: 'gradio-hello-world.hf.space', path: '/' }))).toBe(
      false
    );
  });

  it('huggingface-read-all matches safe methods, including the HEAD that precedes a download', () => {
    expectSchemaExists('huggingface-read-all');
    for (const method of ['GET', 'HEAD', 'OPTIONS'] as const) {
      expect(
        builtinRegistry.get('huggingface-read-all')!.match(
          makeRequest({
            method,
            domain: 'huggingface.co',
            path: '/gpt2/resolve/main/config.json',
          })
        )
      ).toBe(true);
    }
    expect(
      builtinRegistry
        .get('huggingface-read-all')!
        .match(makeRequest({ method: 'POST', domain: 'huggingface.co', path: '/api/repos/create' }))
    ).toBe(false);
  });

  it('huggingface-write-all matches Hub writes but not the paid inference router', () => {
    expectSchemaExists('huggingface-write-all');
    const writeAll = builtinRegistry.get('huggingface-write-all')!;
    expect(
      writeAll.match(
        makeRequest({ method: 'POST', domain: 'huggingface.co', path: '/api/repos/create' })
      )
    ).toBe(true);
    expect(
      writeAll.match(
        makeRequest({ method: 'POST', domain: 'huggingface.co', path: '/api/jobs/acme' })
      )
    ).toBe(true);
    expect(
      writeAll.match(
        makeRequest({ method: 'PUT', domain: 'transfer.xethub.hf.co', path: '/xet/abc' })
      )
    ).toBe(true);
    expect(
      writeAll.match(
        makeRequest({
          method: 'POST',
          domain: 'router.huggingface.co',
          path: '/v1/chat/completions',
        })
      )
    ).toBe(false);
    expect(writeAll.match(makeRequest({ method: 'GET', domain: 'huggingface.co' }))).toBe(false);
  });

  it('huggingface-inference matches a POST to the router only', () => {
    expectSchemaExists('huggingface-inference');
    expect(
      builtinRegistry.get('huggingface-inference')!.match(
        makeRequest({
          method: 'POST',
          domain: 'router.huggingface.co',
          path: '/v1/chat/completions',
        })
      )
    ).toBe(true);
    expect(
      builtinRegistry
        .get('huggingface-inference')!
        .match(makeRequest({ method: 'GET', domain: 'router.huggingface.co' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('huggingface-inference')!
        .match(makeRequest({ method: 'POST', domain: 'huggingface.co' }))
    ).toBe(false);
  });

  it('huggingface-download covers every transport a repository download uses', () => {
    expectSchemaExists('huggingface-download');
    const download = builtinRegistry.get('huggingface-download')!;
    expect(
      download.match(
        makeRequest({
          method: 'HEAD',
          domain: 'huggingface.co',
          path: '/gpt2/resolve/main/config.json',
        })
      )
    ).toBe(true);
    expect(
      download.match(
        makeRequest({
          method: 'GET',
          domain: 'huggingface.co',
          path: '/api/resolve-cache/datasets/stanfordnlp/imdb/abc/README.md',
        })
      )
    ).toBe(true);
    expect(
      download.match(
        makeRequest({ method: 'GET', domain: 'us.aws.cdn.hf.co', path: '/xet-bridge-us/abc123' })
      )
    ).toBe(true);
    expect(
      download.match(
        makeRequest({
          method: 'GET',
          domain: 'huggingface.co',
          path: '/openai-community/gpt2.git/info/refs',
          queryParams: { service: 'git-upload-pack' },
        })
      )
    ).toBe(true);
    expect(
      download.match(
        makeRequest({
          method: 'POST',
          domain: 'huggingface.co',
          path: '/openai-community/gpt2.git/info/lfs/objects/batch',
        })
      )
    ).toBe(true);
    expect(
      download.match(
        makeRequest({
          method: 'GET',
          domain: 'huggingface.co',
          path: '/openai-community/gpt2.git/info/refs',
          queryParams: { service: 'git-receive-pack' },
        })
      )
    ).toBe(false);
    expect(
      download.match(
        makeRequest({
          method: 'POST',
          domain: 'huggingface.co',
          path: '/openai-community/gpt2.git/git-receive-pack',
        })
      )
    ).toBe(false);
    expect(
      download.match(makeRequest({ method: 'GET', domain: 'huggingface.co', path: '/api/models' }))
    ).toBe(false);
  });
});

describe('builtin schemas: openrouter', () => {
  it('openrouter-api matches openrouter.ai', () => {
    expectSchemaExists('openrouter-api');
    expect(
      builtinRegistry
        .get('openrouter-api')!
        .match(makeRequest({ domain: 'openrouter.ai', path: '/api/v1/chat/completions' }))
    ).toBe(true);
  });

  it('openrouter-api rejects unrelated domains', () => {
    expect(
      builtinRegistry
        .get('openrouter-api')!
        .match(makeRequest({ domain: 'openrouter.example.com', path: '/api/v1/models' }))
    ).toBe(false);
  });

  it('openrouter-api rejects non-API paths on openrouter.ai', () => {
    expect(
      builtinRegistry
        .get('openrouter-api')!
        .match(makeRequest({ domain: 'openrouter.ai', path: '/models' }))
    ).toBe(false);
  });

  it('openrouter-read-all matches GET but not writes', () => {
    expectSchemaExists('openrouter-read-all');
    expect(
      builtinRegistry
        .get('openrouter-read-all')!
        .match(makeRequest({ method: 'GET', domain: 'openrouter.ai', path: '/api/v1/models' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('openrouter-read-all')!
        .match(
          makeRequest({ method: 'POST', domain: 'openrouter.ai', path: '/api/v1/chat/completions' })
        )
    ).toBe(false);
  });

  it('openrouter-write-all matches writes but not GET', () => {
    expectSchemaExists('openrouter-write-all');
    const write = builtinRegistry.get('openrouter-write-all')!;
    expect(
      write.match(makeRequest({ method: 'POST', domain: 'openrouter.ai', path: '/api/v1/keys' }))
    ).toBe(true);
    expect(
      write.match(
        makeRequest({ method: 'DELETE', domain: 'openrouter.ai', path: '/api/v1/keys/abc' })
      )
    ).toBe(true);
    expect(write.match(makeRequest({ method: 'GET', domain: 'openrouter.ai' }))).toBe(false);
  });

  it('openrouter-inference matches the credit-consuming model endpoints only', () => {
    expectSchemaExists('openrouter-inference');
    const inference = builtinRegistry.get('openrouter-inference')!;
    // Every model-invoking endpoint in the OpenRouter OpenAPI spec.
    const inferencePaths = [
      '/api/v1/chat/completions',
      '/api/v1/messages',
      '/api/v1/responses',
      '/api/v1/embeddings',
      '/api/v1/rerank',
      '/api/v1/images',
      '/api/v1/videos',
      '/api/v1/audio/speech',
      '/api/v1/audio/transcriptions',
    ];
    for (const path of inferencePaths) {
      expect(
        inference.match(makeRequest({ method: 'POST', domain: 'openrouter.ai', path })),
        `expected inference to match POST ${path}`
      ).toBe(true);
    }
    // Account/key management writes and read-side GETs are excluded.
    expect(
      inference.match(
        makeRequest({ method: 'POST', domain: 'openrouter.ai', path: '/api/v1/keys' })
      )
    ).toBe(false);
    expect(
      inference.match(
        makeRequest({
          method: 'POST',
          domain: 'openrouter.ai',
          path: '/api/v1/generation/feedback',
        })
      )
    ).toBe(false);
    expect(
      inference.match(
        makeRequest({ method: 'GET', domain: 'openrouter.ai', path: '/api/v1/chat/completions' })
      )
    ).toBe(false);
  });
});

describe('builtin schemas: tailscale', () => {
  it('tailscale-api matches api.tailscale.com under /api/', () => {
    expectSchemaExists('tailscale-api');
    const scope = builtinRegistry.get('tailscale-api')!;
    expect(
      scope.match(
        makeRequest({ domain: 'api.tailscale.com', path: '/api/v2/tailnet/example.com/users' })
      )
    ).toBe(true);
    expect(
      scope.match(
        makeRequest({ domain: 'api.tailscale.com', path: '/api/v2/tailnet/example.com/keys' })
      )
    ).toBe(true);
  });

  it('tailscale-api rejects unrelated domains', () => {
    expect(
      builtinRegistry
        .get('tailscale-api')!
        .match(makeRequest({ domain: 'api.tailscale.com.example.com', path: '/api/v2/' }))
    ).toBe(false);
  });

  it('tailscale-api rejects the admin console and sign-in hosts', () => {
    const scope = builtinRegistry.get('tailscale-api')!;
    expect(
      scope.match(makeRequest({ domain: 'console.tailscale.com', path: '/admin/users' }))
    ).toBe(false);
    expect(scope.match(makeRequest({ domain: 'login.tailscale.com', path: '/admin' }))).toBe(false);
  });

  it('tailscale-api rejects non-API paths on api.tailscale.com', () => {
    expect(
      builtinRegistry
        .get('tailscale-api')!
        .match(makeRequest({ domain: 'api.tailscale.com', path: '/' }))
    ).toBe(false);
  });

  it('tailscale-read-all matches GET but not writes', () => {
    expectSchemaExists('tailscale-read-all');
    const read = builtinRegistry.get('tailscale-read-all')!;
    expect(
      read.match(
        makeRequest({
          method: 'GET',
          domain: 'api.tailscale.com',
          path: '/api/v2/tailnet/example.com/users',
        })
      )
    ).toBe(true);
    expect(
      read.match(
        makeRequest({
          method: 'HEAD',
          domain: 'api.tailscale.com',
          path: '/api/v2/tailnet/example.com/users',
        })
      )
    ).toBe(true);
    expect(
      read.match(
        makeRequest({
          method: 'POST',
          domain: 'api.tailscale.com',
          path: '/api/v2/users/123/role',
        })
      )
    ).toBe(false);
  });

  it('tailscale-write-all matches writes but not GET', () => {
    expectSchemaExists('tailscale-write-all');
    const write = builtinRegistry.get('tailscale-write-all')!;
    expect(
      write.match(
        makeRequest({ method: 'POST', domain: 'api.tailscale.com', path: '/api/v2/users/123/role' })
      )
    ).toBe(true);
    expect(
      write.match(
        makeRequest({
          method: 'DELETE',
          domain: 'api.tailscale.com',
          path: '/api/v2/tailnet/example.com/keys/k123',
        })
      )
    ).toBe(true);
    expect(
      write.match(
        makeRequest({
          method: 'PATCH',
          domain: 'api.tailscale.com',
          path: '/api/v2/tailnet/example.com/settings',
        })
      )
    ).toBe(true);
    expect(
      write.match(
        makeRequest({
          method: 'GET',
          domain: 'api.tailscale.com',
          path: '/api/v2/tailnet/example.com/users',
        })
      )
    ).toBe(false);
  });
});

describe('builtin schemas: fastmail', () => {
  /** A JMAP method-call envelope: `POST /jmap/api/` carrying the named calls. */
  function jmapRequest(methodNames: readonly string[], domain = 'phl.api.fastmail.com') {
    return makeRequest({
      domain,
      method: 'POST',
      path: '/jmap/api/',
      parsedBody: {
        using: ['urn:ietf:params:jmap:core', 'urn:ietf:params:jmap:mail'],
        methodCalls: methodNames.map((name, index) => [name, {}, String(index)]),
      },
    });
  }

  it('fastmail-api matches the API host, its regional shards, and the blob host', () => {
    expectSchemaExists('fastmail-api');
    const api = builtinRegistry.get('fastmail-api')!;
    for (const domain of [
      'api.fastmail.com',
      'phl.api.fastmail.com',
      'www.fastmailusercontent.com',
      'phl-www.fastmailusercontent.com',
    ]) {
      expect(api.match(makeRequest({ domain })), `expected fastmail-api to match ${domain}`).toBe(
        true
      );
    }
  });

  it('fastmail-api rejects lookalike and DAV domains', () => {
    const api = builtinRegistry.get('fastmail-api')!;
    // The DAV hosts take a different credential and have their own schemas.
    expect(api.match(makeRequest({ domain: 'carddav.fastmail.com' }))).toBe(false);
    expect(api.match(makeRequest({ domain: 'api.fastmail.com.evil.test' }))).toBe(false);
    expect(api.match(makeRequest({ domain: 'fastmailusercontent.com.evil.test' }))).toBe(false);
  });

  it('fastmail-read-all matches read-only method calls, the session document and downloads', () => {
    expectSchemaExists('fastmail-read-all');
    const read = builtinRegistry.get('fastmail-read-all')!;
    expect(read.match(jmapRequest(['Email/get', 'Mailbox/changes', 'Thread/get']))).toBe(true);
    expect(read.match(jmapRequest(['Email/query', 'Email/queryChanges']))).toBe(true);
    expect(
      read.match(makeRequest({ domain: 'api.fastmail.com', method: 'GET', path: '/jmap/session' }))
    ).toBe(true);
    expect(
      read.match(
        makeRequest({
          domain: 'phl-www.fastmailusercontent.com',
          method: 'GET',
          path: '/jmap/download/u1/G1/message.eml',
        })
      )
    ).toBe(true);
  });

  it('fastmail-read-all rejects a batch where any single call writes', () => {
    // JMAP batches many calls into one request, so a read-only grant is only
    // meaningful if one write anywhere in the envelope disqualifies the whole
    // request.
    const read = builtinRegistry.get('fastmail-read-all')!;
    expect(read.match(jmapRequest(['Email/set']))).toBe(false);
    expect(read.match(jmapRequest(['Email/get', 'Email/set']))).toBe(false);
    expect(read.match(jmapRequest(['Email/get', 'Mailbox/get', 'EmailSubmission/set']))).toBe(
      false
    );
  });

  it('fastmail-write-all matches writes and blob uploads', () => {
    expectSchemaExists('fastmail-write-all');
    const write = builtinRegistry.get('fastmail-write-all')!;
    expect(write.match(jmapRequest(['Email/set', 'Mailbox/set']))).toBe(true);
    expect(write.match(jmapRequest(['Email/import']))).toBe(true);
    expect(
      write.match(
        makeRequest({ domain: 'phl.api.fastmail.com', method: 'POST', path: '/jmap/upload/u1/' })
      )
    ).toBe(true);
    expect(write.match(jmapRequest(['Email/get']))).toBe(false);
  });

  it('per-capability schemas keep mail, contacts and calendars apart', () => {
    for (const name of [
      'fastmail-read-mail',
      'fastmail-read-contacts',
      'fastmail-read-calendars',
    ]) {
      expectSchemaExists(name);
    }
    const mail = builtinRegistry.get('fastmail-read-mail')!;
    const contacts = builtinRegistry.get('fastmail-read-contacts')!;
    const calendars = builtinRegistry.get('fastmail-read-calendars')!;

    expect(mail.match(jmapRequest(['Email/get', 'Mailbox/get']))).toBe(true);
    expect(mail.match(jmapRequest(['ContactCard/get']))).toBe(false);
    expect(mail.match(jmapRequest(['CalendarEvent/get']))).toBe(false);

    expect(contacts.match(jmapRequest(['AddressBook/get', 'ContactCard/query']))).toBe(true);
    expect(contacts.match(jmapRequest(['Email/get']))).toBe(false);
    expect(contacts.match(jmapRequest(['ContactCard/set']))).toBe(false);

    expect(calendars.match(jmapRequest(['Calendar/get', 'CalendarEvent/query']))).toBe(true);
    expect(calendars.match(jmapRequest(['Email/get']))).toBe(false);
  });

  it('fastmail-send-mail is separate from fastmail-write-mail', () => {
    expectSchemaExists('fastmail-send-mail');
    const send = builtinRegistry.get('fastmail-send-mail')!;
    const writeMail = builtinRegistry.get('fastmail-write-mail')!;
    // Sending is externally visible and irreversible, so mailbox writes must not
    // carry it along.
    expect(send.match(jmapRequest(['EmailSubmission/set']))).toBe(true);
    expect(writeMail.match(jmapRequest(['EmailSubmission/set']))).toBe(false);
    expect(writeMail.match(jmapRequest(['Email/set', 'Mailbox/set']))).toBe(true);
  });

  it('fastmail-session covers discovery without exposing content', () => {
    expectSchemaExists('fastmail-session');
    const session = builtinRegistry.get('fastmail-session')!;
    expect(
      session.match(
        makeRequest({ domain: 'api.fastmail.com', method: 'GET', path: '/jmap/session' })
      )
    ).toBe(true);
    expect(
      session.match(
        makeRequest({ domain: 'api.fastmail.com', method: 'GET', path: '/.well-known/jmap' })
      )
    ).toBe(true);
    expect(session.match(jmapRequest(['Email/get']))).toBe(false);
  });
});

describe('builtin schemas: fastmail (DAV scope)', () => {
  it('fastmail-dav-api matches the CardDAV and CalDAV hosts only', () => {
    expectSchemaExists('fastmail-dav-api');
    const api = builtinRegistry.get('fastmail-dav-api')!;
    for (const domain of ['carddav.fastmail.com', 'caldav.fastmail.com']) {
      expect(api.match(makeRequest({ domain })), `expected match for ${domain}`).toBe(true);
    }
    // The JMAP hosts take a different credential entirely.
    expect(api.match(makeRequest({ domain: 'api.fastmail.com' }))).toBe(false);
    expect(api.match(makeRequest({ domain: 'carddav.fastmail.com.evil.test' }))).toBe(false);
  });

  it('fastmail-dav read and write split on the DAV method verbs', () => {
    expectSchemaExists('fastmail-dav-read-all');
    expectSchemaExists('fastmail-dav-write-all');
    const read = builtinRegistry.get('fastmail-dav-read-all')!;
    const write = builtinRegistry.get('fastmail-dav-write-all')!;
    const dav = {
      domain: 'carddav.fastmail.com',
      path: '/dav/addressbooks/user/a@b.test/Default/',
    };

    for (const method of ['GET', 'PROPFIND', 'REPORT', 'OPTIONS', 'HEAD']) {
      expect(read.match(makeRequest({ ...dav, method })), `read should match ${method}`).toBe(true);
      expect(write.match(makeRequest({ ...dav, method })), `write should not match ${method}`).toBe(
        false
      );
    }
    for (const method of ['PUT', 'DELETE', 'PROPPATCH', 'MKCOL', 'MOVE']) {
      expect(write.match(makeRequest({ ...dav, method })), `write should match ${method}`).toBe(
        true
      );
      expect(read.match(makeRequest({ ...dav, method })), `read should not match ${method}`).toBe(
        false
      );
    }
  });

  it('fastmail-dav per-capability schemas split on collection path', () => {
    const contacts = builtinRegistry.get('fastmail-dav-read-contacts')!;
    const calendars = builtinRegistry.get('fastmail-dav-read-calendars')!;
    expect(
      contacts.match(
        makeRequest({
          domain: 'carddav.fastmail.com',
          method: 'PROPFIND',
          path: '/dav/addressbooks/user/a@b.test/Default/',
        })
      )
    ).toBe(true);
    expect(
      contacts.match(
        makeRequest({
          domain: 'caldav.fastmail.com',
          method: 'PROPFIND',
          path: '/dav/calendars/user/a@b.test/Default/',
        })
      )
    ).toBe(false);
    expect(
      calendars.match(
        makeRequest({
          domain: 'caldav.fastmail.com',
          method: 'PROPFIND',
          path: '/dav/calendars/user/a@b.test/Default/',
        })
      )
    ).toBe(true);
  });

  it('fastmail-dav-discover covers the principal lookup a client must make first', () => {
    expectSchemaExists('fastmail-dav-discover');
    const discover = builtinRegistry.get('fastmail-dav-discover')!;
    expect(
      discover.match(
        makeRequest({
          domain: 'carddav.fastmail.com',
          method: 'PROPFIND',
          path: '/dav/principals/',
        })
      )
    ).toBe(true);
    for (const path of ['/dav/', '/dav', '/.well-known/carddav', '/.well-known/caldav']) {
      for (const method of ['PROPFIND', 'OPTIONS']) {
        expect(discover.match(makeRequest({ domain: 'carddav.fastmail.com', method, path }))).toBe(
          true
        );
      }
    }
    expect(
      discover.match(makeRequest({ domain: 'carddav.fastmail.com', method: 'GET', path: '/dav/' }))
    ).toBe(false);
    expect(
      discover.match(
        makeRequest({
          domain: 'carddav.fastmail.com',
          method: 'PROPFIND',
          path: '/dav/addressbooks/user/a@b.test/',
        })
      )
    ).toBe(false);
  });
});

describe('builtin schemas: asana', () => {
  it('asana scope matches app.asana.com', () => {
    expectSchemaExists('asana-api');
    expect(
      builtinRegistry
        .get('asana-api')!
        .match(makeRequest({ domain: 'app.asana.com', path: '/api/1.0/tasks' }))
    ).toBe(true);
    expect(
      builtinRegistry.get('asana-api')!.match(makeRequest({ domain: 'asana.example.com' }))
    ).toBe(false);
    expect(
      builtinRegistry
        .get('asana-api')!
        .match(makeRequest({ domain: 'app.asana.com', path: '/0/inbox' }))
    ).toBe(false);
  });

  it('asana-read-tasks covers tasks, subtasks, project tasks, and search but not comments', () => {
    expectSchemaExists('asana-read-tasks');
    const readTasks = builtinRegistry.get('asana-read-tasks')!;
    expect(readTasks.match(makeRequest({ method: 'GET', path: '/api/1.0/tasks' }))).toBe(true);
    expect(readTasks.match(makeRequest({ method: 'GET', path: '/api/1.0/tasks/1/subtasks' }))).toBe(
      true
    );
    expect(readTasks.match(makeRequest({ method: 'GET', path: '/api/1.0/projects/1/tasks' }))).toBe(
      true
    );
    expect(
      readTasks.match(makeRequest({ method: 'GET', path: '/api/1.0/workspaces/1/tasks/search' }))
    ).toBe(true);
    expect(readTasks.match(makeRequest({ method: 'GET', path: '/api/1.0/tasks/1/stories' }))).toBe(
      false
    );
    expect(readTasks.match(makeRequest({ method: 'GET', path: '/api/1.0/projects/1' }))).toBe(
      false
    );
  });

  it('asana-write-tasks covers task changes and moves but not comments or attachments', () => {
    expectSchemaExists('asana-write-tasks');
    const writeTasks = builtinRegistry.get('asana-write-tasks')!;
    expect(writeTasks.match(makeRequest({ method: 'POST', path: '/api/1.0/tasks' }))).toBe(true);
    expect(writeTasks.match(makeRequest({ method: 'PUT', path: '/api/1.0/tasks/1' }))).toBe(true);
    expect(
      writeTasks.match(makeRequest({ method: 'POST', path: '/api/1.0/tasks/1/addProject' }))
    ).toBe(true);
    expect(
      writeTasks.match(makeRequest({ method: 'POST', path: '/api/1.0/sections/1/addTask' }))
    ).toBe(true);
    expect(
      writeTasks.match(makeRequest({ method: 'POST', path: '/api/1.0/tasks/1/stories' }))
    ).toBe(false);
    expect(
      writeTasks.match(makeRequest({ method: 'POST', path: '/api/1.0/tasks/1/attachments' }))
    ).toBe(false);
  });

  it('asana-write-comments covers stories and attachments', () => {
    expectSchemaExists('asana-write-comments');
    const writeComments = builtinRegistry.get('asana-write-comments')!;
    expect(
      writeComments.match(makeRequest({ method: 'POST', path: '/api/1.0/tasks/1/stories' }))
    ).toBe(true);
    expect(writeComments.match(makeRequest({ method: 'PUT', path: '/api/1.0/stories/1' }))).toBe(
      true
    );
    expect(writeComments.match(makeRequest({ method: 'POST', path: '/api/1.0/attachments' }))).toBe(
      true
    );
    expect(writeComments.match(makeRequest({ method: 'PUT', path: '/api/1.0/tasks/1' }))).toBe(
      false
    );
  });

  it('asana-read-projects excludes the tasks inside projects and sections', () => {
    expectSchemaExists('asana-read-projects');
    const readProjects = builtinRegistry.get('asana-read-projects')!;
    expect(readProjects.match(makeRequest({ method: 'GET', path: '/api/1.0/projects/1' }))).toBe(
      true
    );
    expect(
      readProjects.match(makeRequest({ method: 'GET', path: '/api/1.0/projects/1/sections' }))
    ).toBe(true);
    expect(
      readProjects.match(makeRequest({ method: 'GET', path: '/api/1.0/workspaces/1/projects' }))
    ).toBe(true);
    expect(
      readProjects.match(makeRequest({ method: 'GET', path: '/api/1.0/projects/1/tasks' }))
    ).toBe(false);
    expect(
      readProjects.match(makeRequest({ method: 'GET', path: '/api/1.0/sections/1/tasks' }))
    ).toBe(false);
  });

  it('asana-write-projects covers section insertion but not moving tasks', () => {
    expectSchemaExists('asana-write-projects');
    const writeProjects = builtinRegistry.get('asana-write-projects')!;
    expect(
      writeProjects.match(
        makeRequest({ method: 'POST', path: '/api/1.0/projects/1/sections/insert' })
      )
    ).toBe(true);
    expect(
      writeProjects.match(makeRequest({ method: 'POST', path: '/api/1.0/sections/1/addTask' }))
    ).toBe(false);
  });

  it('asana-read-workspace excludes projects, tasks, and goals under workspaces', () => {
    expectSchemaExists('asana-read-workspace');
    const readWorkspace = builtinRegistry.get('asana-read-workspace')!;
    expect(readWorkspace.match(makeRequest({ method: 'GET', path: '/api/1.0/users/me' }))).toBe(
      true
    );
    expect(
      readWorkspace.match(makeRequest({ method: 'GET', path: '/api/1.0/workspaces/1/typeahead' }))
    ).toBe(true);
    expect(
      readWorkspace.match(makeRequest({ method: 'GET', path: '/api/1.0/workspaces/1/projects' }))
    ).toBe(false);
    expect(
      readWorkspace.match(
        makeRequest({ method: 'GET', path: '/api/1.0/workspaces/1/tasks/search' })
      )
    ).toBe(false);
  });

  it('asana-batch matches POST to the batch endpoint only', () => {
    expectSchemaExists('asana-batch');
    expect(
      builtinRegistry
        .get('asana-batch')!
        .match(makeRequest({ method: 'POST', path: '/api/1.0/batch' }))
    ).toBe(true);
    expect(
      builtinRegistry
        .get('asana-batch')!
        .match(makeRequest({ method: 'GET', path: '/api/1.0/batch' }))
    ).toBe(false);
  });
});
