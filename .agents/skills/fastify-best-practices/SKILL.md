---
name: fastify-best-practices
description: Apply framework-specific Fastify mechanics such as plugins, hooks, serialization, authentication, CORS, WebSockets, performance, or deployment. For routes and wiring in Stratify applications, use fastify-stratify first.
---

# Fastify Best Practices

Use this skill when a task needs Fastify-specific behavior, including framework internals. For application wiring, use the repository's `$fastify-stratify` conventions first. Read only the rule files needed for the task.

| Concern                                                                   | Read                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plugins, encapsulation, decorators, or request lifecycle                  | [plugins.md](rules/plugins.md), [decorators.md](rules/decorators.md), or [hooks.md](rules/hooks.md)                                                                                                                               |
| Routes, validation, response serialization, or errors                     | [routes.md](rules/routes.md), [schemas.md](rules/schemas.md), [serialization.md](rules/serialization.md), or [error-handling.md](rules/error-handling.md)                                                                         |
| Authentication, CORS, cookies, sessions, or security headers              | [authentication.md](rules/authentication.md) or [cors-security.md](rules/cors-security.md)                                                                                                                                        |
| Logging, configuration, or production deployment                          | [logging.md](rules/logging.md), [configuration.md](rules/configuration.md), or [deployment.md](rules/deployment.md)                                                                                                               |
| Database integration, performance, tests, proxies, uploads, or WebSockets | [database.md](rules/database.md), [performance.md](rules/performance.md), [testing.md](rules/testing.md), [http-proxy.md](rules/http-proxy.md), [content-type.md](rules/content-type.md), or [websockets.md](rules/websockets.md) |
| Framework TypeScript integration                                          | [typescript.md](rules/typescript.md)                                                                                                                                                                                              |

Prefer Fastify's encapsulation, schema validation and serialization, async lifecycle, built-in capabilities, and official plugins. Repository-specific Stratify boundaries and authorization rules take precedence over generic examples in these references.
