---
name: core-fastify
description: Preserve Fastify plugin encapsulation, registration order, route and hook builders, application lifecycle and adapter or installer boundaries when developing Stratify Core.
---

# Core Fastify integration

Use Fastify 5 semantics and existing Stratify builders. Inspect the installed
Fastify types and relevant upstream documentation when behavior depends on
a specific Fastify version.

- Modules are registered using `fastify-plugin` and default to
  `encapsulate: true`. Preserve parent, child and sibling visibility.
- Registration order within a module is hooks, installers, controllers, then
  child modules. Changing it may alter decorator availability and hook scope.
  Put new registration behavior in the existing owning path rather than
  registering the same thing independently from `createApp`.
- Controllers register HTTP routes, hooks register lifecycle callbacks and
  installers configure Fastify. Installers receive unrestricted Fastify
  access; do not impose the adapter restrictions on them.
- Stratify adapters expose Fastify-derived values. Each module registration
  creates its own adapter cache; hooks and controllers in that module share
  one cached value per adapter object. Keep the read-only view and the
  blocked configuration/control APIs in `src/fastify/adapter-fastify-instance.ts`
  consistent with the public type. It is an API boundary for correct usage,
  not a sandbox for running untrusted code.
- Preserve the requirement that routes, HTTP hooks and application hooks
  use async callbacks. The runtime guard rejects synchronous functions,
  including callback-style hooks. Do not mix promise and done-callback
  completion or change the public builder signatures during refactors.
- Preserve TypeBox schema-derived request typing and Fastify validation and
  serialization instead of inventing a parallel schema or HTTP pipeline.
- `createApp` accepts either a supplied Fastify instance or server options,
  never both; it calls `ready()` and returns the ready instance. Preserve
  provider lifecycle order, application decorations and shutdown semantics.
  Do not start a listening socket simply to initialize an application.

Test integration with real module registration and Fastify injection.
Exercise the affected encapsulation, registration, success, failure and
cleanup behavior, not just mocked registration calls. See
[core-testing](../core-testing/SKILL.md).
