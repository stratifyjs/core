---
name: stratify-core
description: Develop the Stratify framework internals while preserving its public API, dependency resolution, module scoping, binding, override and lifecycle semantics. Use for Core source changes, not application architecture.
---

# Stratify Core

Stratify composes ordinary Fastify facilities; it does not replace the plugin
system, route registration or request lifecycle. Keep the framework small and
independent of application domains, authentication, persistence and environment
configuration. Prefer existing resolution and registration paths over new layers.

## Source map

| Path | Responsibility |
| --- | --- |
| `src/index.ts` | Public entry point, `createApp`, graph traversal, lifecycle, `fastify.ioc` and `describeTree` |
| `src/container/container.ts` | Contract lookup, overrides, provider resolution and singleton cache |
| `src/providers/` | Providers, contracts, dependencies, lifecycle definitions and `withProviders` |
| `src/modules/` | Module creation, reachable binding validation and Fastify plugin registration |
| `src/controllers/`, `src/hooks/` | Typed route and lifecycle builders and registration |
| `src/fastify/` | Adapters, restricted Fastify view and installers |
| `src/printer/`, `src/utils/` | Tree rendering and shared runtime helpers |
| `src/errors.ts` | Internal framework error constructors |

## Dependency injection invariants

- Names and identity are distinct. Reject different module objects with the
  same module name in the tree, and different provider objects with the same
  provider name in the graph collected from registered components. Reusing
  the same object is not a duplicate.
- Providers are lazy async singletons per Container, keyed by the resolved
  provider object. Cache the promise, not just its fulfillment, so concurrent
  callers share one instantiation. Preserve caching scope and failure behavior.
- Contracts are placeholders. Resolve them against the current module's
  bindings by name **before** applying name-based overrides. A parent or sibling
  binding does not supply the current module. Missing bindings are errors.
- Validate bindings against contracts reachable from the module's hooks,
  installers, controllers and transitive provider dependencies. Count reachability
  in both the original graph and the overridden graph: an override may bypass
  production bindings or introduce new ones. Reject unreachable, shadowed and
  contract-only bindings. Keep validation and actual lookup consistent.
- A provider may not have a direct dependency with its own name.
  `withProviders` returns a new provider; replacements must retain the original
  dependency keys and provider names. Its independent `resolve()` path creates
  a fresh container without application bindings.
- Provider `onReady` and `onClose` run in the root context. Providers declaring
  these hooks cannot directly depend on module-local contracts. The
  `onError` type exists but is not currently invoked by `createApp`; do not add
  lifecycle behavior as a side effect of a refactor.
- `fastify.ioc.get` resolves registered providers by object or name using their
  recorded module context and the application container; preserve that scope.

For registration and HTTP lifecycle changes, also read
[core-fastify](../core-fastify/SKILL.md).

## Public API and maintainability

- Keep explicit named exports in the feature barrels. The root combines those
  barrels; registration, identity, resolution, cache and builder internals
  must not leak into the package API. Import private helpers from their defining
  files. Do not expose helpers merely to test them.
- Preserve factory aliases (`provider`, `mod`, `controller`, `hooks`,
  `installer`, `adapter`) as equivalents of their `create*` factories.
- Keep public generics precise; see [core-typescript](../core-typescript/SKILL.md).
  Put shared behavior with its true owner, keep change scope small, use
  intent-revealing names and avoid speculative abstractions.
- Preserve framework error diagnostics and application/Fastify error identity;
  see [core-testing](../core-testing/SKILL.md) for error conventions.
- Compare source, runtime tests, declaration tests and the relevant
  [public documentation](https://stratifyjs.github.io/) when changing public
  behavior. Flag discrepancies rather than silently redefining the contract.
  Describe migration needs and effects on the CLI template and example apps
  without assuming those repositories are present or use an unpublished build.
