import { describe, type TestContext, test } from "node:test";
import { FastifyError } from "@fastify/error";
import * as errors from "./errors";

type ErrorCase = {
  error: FastifyError;
  message: string;
  base: ErrorConstructor;
};

// Each constructor must have an independent example of its public diagnostic.
const cases = {
  STRATIFY_ERR_PROVIDER_NOT_REGISTERED: {
    error: new errors.STRATIFY_ERR_PROVIDER_NOT_REGISTERED("missing-%s-%d"),
    message: 'Provider "missing-%s-%d" is not registered in the application.',
    base: Error,
  },
  STRATIFY_ERR_AMBIGUOUS_PROVIDER: {
    error: new errors.STRATIFY_ERR_AMBIGUOUS_PROVIDER("repository"),
    message:
      'Provider "repository" resolves to multiple module bindings. Use a concrete provider definition for application-wide lookup.',
    base: Error,
  },
  STRATIFY_ERR_CONTAINER_CLOSING: {
    error: new errors.STRATIFY_ERR_CONTAINER_CLOSING("repository"),
    message:
      'Cannot acquire provider "repository" during or after application shutdown.',
    base: Error,
  },
  STRATIFY_ERR_CONFLICTING_APP_OPTIONS: {
    error: new errors.STRATIFY_ERR_CONFLICTING_APP_OPTIONS(),
    message: "Either provide fastifyInstance or serverOptions, not both.",
    base: Error,
  },
  STRATIFY_ERR_DUPLICATE_MODULE_NAME: {
    error: new errors.STRATIFY_ERR_DUPLICATE_MODULE_NAME("tasks", "m1", "m2"),
    message:
      'Duplicate module name "tasks" bound to different instances: m1 vs m2.',
    base: Error,
  },
  STRATIFY_ERR_DUPLICATE_PROVIDER_NAME: {
    error: new errors.STRATIFY_ERR_DUPLICATE_PROVIDER_NAME("repo", "p1", "p2"),
    message:
      'Duplicate provider name "repo" bound to different instances: p1 vs p2.',
    base: Error,
  },
  STRATIFY_ERR_MISSING_CONTRACT_BINDING: {
    error: new errors.STRATIFY_ERR_MISSING_CONTRACT_BINDING("mailer", "root"),
    message: 'Contract provider "mailer" has no binding in module "root".',
    base: Error,
  },
  STRATIFY_ERR_INVALID_MODULE_BINDINGS: {
    error: new errors.STRATIFY_ERR_INVALID_MODULE_BINDINGS(
      '"tasks"',
      '  - "unused": no matching contract dependency found.',
    ),
    message: [
      'Invalid bindings in module "tasks":',
      '  - "unused": no matching contract dependency found.',
      "Bindings must implement contracts reachable from the module's controllers, hooks, installers or provider dependencies.",
      "To fix: inject a matching contract or remove the unused binding and inject the concrete provider directly.",
    ].join("\n"),
    base: Error,
  },
  STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT: {
    error: new errors.STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT(
      "service",
      "repo",
      "repository",
      '"fake"',
    ),
    message:
      'Provider "service" cannot replace dependency "repo": expected provider "repository", received "fake".',
    base: Error,
  },
  STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY: {
    error: new errors.STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY("service"),
    message:
      'Provider "service" cannot depend on a provider with the same name.',
    base: Error,
  },
  STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES: {
    error: new errors.STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES(
      "service",
      "onReady, onClose",
      '"mailer", "db"',
    ),
    message: [
      'Invalid provider "service": cannot declare both lifecycle hooks and contract dependencies.',
      "Detected hooks: [onReady, onClose].",
      'Detected contract dependencies: ["mailer", "db"].',
      "Hooks execute in the root context, while contracts are bound at module level.",
      "To fix: remove the contract dependencies from this provider or relocate its hooks.",
    ].join("\n"),
    base: Error,
  },
  STRATIFY_ERR_ADAPTER_FORBIDDEN_API: {
    error: new errors.STRATIFY_ERR_ADAPTER_FORBIDDEN_API("register"),
    message:
      'Fastify API "register" is not available in adapters. ' +
      "Use an installer to configure or control the Fastify instance.",
    base: TypeError,
  },
  STRATIFY_ERR_ADAPTER_READ_ONLY: {
    error: new errors.STRATIFY_ERR_ADAPTER_READ_ONLY(),
    message:
      "The Fastify instance is read-only in adapters. " +
      "Use an installer to configure or control the Fastify instance.",
    base: TypeError,
  },
  STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK: {
    error: new errors.STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK("/bad handler"),
    message:
      'Expected an async function for "/bad handler". ' +
      "Stratify enforces the use of async functions for asynchronous hooks and route handlers " +
      "to avoid mixing promise and callback paradigms, which can cause unexpected behavior.",
    base: TypeError,
  },
  STRATIFY_ERR_EXPECTED_SYNC_CALLBACK: {
    error: new errors.STRATIFY_ERR_EXPECTED_SYNC_CALLBACK("onRoute"),
    message:
      'Expected a synchronous function for "onRoute". ' +
      "Fastify registration hooks do not await promises.",
    base: TypeError,
  },
} satisfies Record<keyof typeof errors, ErrorCase>;

describe("framework errors", () => {
  test("every error constructor has a corresponding test case", (t: TestContext) => {
    t.assert.deepStrictEqual(
      Object.keys(cases).sort(),
      Object.keys(errors).sort(),
    );
  });

  for (const [code, { error, base, message }] of Object.entries(cases)) {
    test(code, (t: TestContext) => {
      t.assert.match(code, /^STRATIFY_ERR_[A-Z_]+$/);
      t.assert.strictEqual(error.code, code);
      t.assert.strictEqual(error.name, "FastifyError");
      t.assert.strictEqual(error.message, message);
      t.assert.strictEqual(error.statusCode, 500);
      t.assert.ok(error instanceof FastifyError);
      t.assert.ok(error instanceof base);
      t.assert.strictEqual(error instanceof TypeError, base === TypeError);
    });
  }
});
