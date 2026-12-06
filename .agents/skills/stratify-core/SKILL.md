---
name: stratify-core
description: Develop Core internals and public APIs while preserving dependency injection, Fastify composition, identity, scope and lifecycle.
---

# Core architecture

Keep Core a small composition layer: explicit dependencies, cohesive owners,
minimal public surface and no application policies. Keep bootstrap in
`src/index.ts`, registration in `src/modules/module.ts`, and resolution in
`src/container/container.ts`. Avoid parallel paths, hidden global state
and speculative abstractions.

## DI contracts

- Distinct module objects in the tree and distinct provider objects in the
  registered dependency graph cannot share a name. Reuse of an object is valid.
- Providers are lazy singletons per container, keyed by resolved provider
  identity. Cache the promise to deduplicate concurrent instantiation.
- Match contracts by name in the current module's bindings, then apply
  name-based overrides. Never inherit another module's bindings.
- Reject unused, shadowed or contract-only bindings. Check reachability from
  hooks, installers, controllers and transitive dependencies in both original
  and overridden graphs; keep validation consistent with lookup.
- Reject direct same-name dependencies. `withProviders` creates a new provider
  retaining existing dependency keys and names. `resolve()` uses a fresh
  container without module bindings.
- `fastify.ioc.get` resolves registered providers by object/name in their
  recorded context using the application's container.
- Provider `onReady` and `onClose` run in the root context; these providers
  cannot directly depend on contracts. `onError` is typed but not invoked yet.

## Fastify contracts

- Modules default to encapsulation. Register hooks, installers, controllers,
  then child modules. Preserve Fastify visibility, validation and serialization.
- Installers have full Fastify access. Adapters expose Fastify-derived values,
  cached by adapter object per module and shared by hooks/controllers. Keep
  their read-only API restriction and type aligned; it is not a security sandbox.
- Registration hooks (`onRoute`, `onRegister`) are synchronous and must not
  return promises. Other hooks and route handlers require native async callbacks;
  never mix promises and `done`. Fastify route error handlers are a separate
  contract. Validate registration hook declarations without wrapping callbacks;
  Fastify invokes the original functions and does not await returned promises.
  TypeScript and registration-time guards cannot detect every invalid return
  from a widened or untyped synchronous function.
- `createApp` accepts a supplied instance or server options, not both; it
  returns after `ready()`, without listening. Preserve lifecycle and cleanup.

## Public boundaries

- Export intentional symbols through explicit feature barrels and preserve
  factory aliases. Keep registration, identity, cache and builders internal;
  import private helpers from their owning files.
- Preserve exact dependency/adapter map, TypeBox schema and module tuple
  inference, callback variance and `_prov`, `_mod`, `_adapter` markers. Keep
  strict types, use `unknown` and guards at runtime boundaries, and justify
  necessary type erasure or assertions. Never cast away a real error.
- Validate invalid configuration at its owner; do not bypass Fastify schema
  validation or expose secrets. Never compile untrusted schemas.
- For changes affecting trust boundaries, shared state, initialization or
  resource ownership, use the relevant [core-security](../core-security/SKILL.md)
  guidance. Preserve per-application state and the public lifecycle contract;
  do not turn application composition abstractions into a security sandbox.
- Verify source, tests and [public docs](https://stratifyjs.github.io/) before
  changing a contract. Explain intentional incompatibilities, migration and
  downstream CLI/example implications; do not assume unpublished versions
  are installed. Use [core-testing](../core-testing/SKILL.md) for regressions.
