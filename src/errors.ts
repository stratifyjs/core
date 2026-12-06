import createError from "@fastify/error";

export const STRATIFY_ERR_PROVIDER_NOT_REGISTERED = createError<[string]>(
  "STRATIFY_ERR_PROVIDER_NOT_REGISTERED",
  'Provider "%s" is not registered in the application.',
);

export const STRATIFY_ERR_AMBIGUOUS_PROVIDER = createError<[string]>(
  "STRATIFY_ERR_AMBIGUOUS_PROVIDER",
  'Provider "%s" resolves to multiple module bindings. Use a concrete provider definition for application-wide lookup.',
);

export const STRATIFY_ERR_CONTAINER_CLOSING = createError<[string]>(
  "STRATIFY_ERR_CONTAINER_CLOSING",
  'Cannot acquire provider "%s" during or after application shutdown.',
);

export const STRATIFY_ERR_CONFLICTING_APP_OPTIONS = createError<[]>(
  "STRATIFY_ERR_CONFLICTING_APP_OPTIONS",
  "Either provide fastifyInstance or serverOptions, not both.",
);

export const STRATIFY_ERR_DUPLICATE_MODULE_NAME = createError<
  [string, string, string]
>(
  "STRATIFY_ERR_DUPLICATE_MODULE_NAME",
  'Duplicate module name "%s" bound to different instances: %s vs %s.',
);

export const STRATIFY_ERR_DUPLICATE_PROVIDER_NAME = createError<
  [string, string, string]
>(
  "STRATIFY_ERR_DUPLICATE_PROVIDER_NAME",
  'Duplicate provider name "%s" bound to different instances: %s vs %s.',
);

export const STRATIFY_ERR_MISSING_CONTRACT_BINDING = createError<
  [string, string]
>(
  "STRATIFY_ERR_MISSING_CONTRACT_BINDING",
  'Contract provider "%s" has no binding in module "%s".',
);

export const STRATIFY_ERR_INVALID_MODULE_BINDINGS = createError<
  [string, string]
>(
  "STRATIFY_ERR_INVALID_MODULE_BINDINGS",
  [
    "Invalid bindings in module %s:",
    "%s",
    "Bindings must implement contracts reachable from the module's controllers, hooks, installers or provider dependencies.",
    "To fix: inject a matching contract or remove the unused binding and inject the concrete provider directly.",
  ].join("\n"),
);

export const STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT = createError<
  [string, string, string, string]
>(
  "STRATIFY_ERR_INVALID_DEPENDENCY_REPLACEMENT",
  'Provider "%s" cannot replace dependency "%s": expected provider "%s", received %s.',
);

export const STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY = createError<[string]>(
  "STRATIFY_ERR_PROVIDER_SELF_DEPENDENCY",
  'Provider "%s" cannot depend on a provider with the same name.',
);

export const STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES = createError<
  [string, string, string]
>(
  "STRATIFY_ERR_LIFECYCLE_CONTRACT_DEPENDENCIES",
  [
    'Invalid provider "%s": cannot declare both lifecycle hooks and contract dependencies.',
    "Detected hooks: [%s].",
    "Detected contract dependencies: [%s].",
    "Hooks execute in the root context, while contracts are bound at module level.",
    "To fix: remove the contract dependencies from this provider or relocate its hooks.",
  ].join("\n"),
);

export const STRATIFY_ERR_ADAPTER_FORBIDDEN_API = createError<[string]>(
  "STRATIFY_ERR_ADAPTER_FORBIDDEN_API",
  'Fastify API "%s" is not available in adapters. ' +
    "Use an installer to configure or control the Fastify instance.",
  500,
  TypeError,
);

export const STRATIFY_ERR_ADAPTER_READ_ONLY = createError<[]>(
  "STRATIFY_ERR_ADAPTER_READ_ONLY",
  "The Fastify instance is read-only in adapters. " +
    "Use an installer to configure or control the Fastify instance.",
  500,
  TypeError,
);

export const STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK = createError<[string]>(
  "STRATIFY_ERR_EXPECTED_ASYNC_CALLBACK",
  'Expected an async function for "%s". ' +
    "Stratify enforces the use of async functions for asynchronous hooks and route handlers " +
    "to avoid mixing promise and callback paradigms, which can cause unexpected behavior.",
  500,
  TypeError,
);

export const STRATIFY_ERR_EXPECTED_SYNC_CALLBACK = createError<[string]>(
  "STRATIFY_ERR_EXPECTED_SYNC_CALLBACK",
  'Expected a synchronous function for "%s". ' +
    "Fastify registration hooks do not await promises.",
  500,
  TypeError,
);
