---
name: core-security
description: Review security-sensitive Core code, Node.js memory and resource safety, npm supply-chain security, CI and maintainer safeguards. Use for relevant implementation changes, defensive reviews and security response, not every routine edit.
---

# Core security

Core is a library, not a deployed application. Treat registered application
code, providers, plugins, schemas and DI configuration as trusted code; treat
request data and other external inputs as untrusted. Fastify encapsulation,
DI visibility, TypeScript types and adapter restrictions are not security
sandboxes for arbitrary code running in the same process. Preserve ownership
and application control; do not introduce a parallel security policy in Core.

Read only the references relevant to the task:

| Concern | Reference |
| --- | --- |
| Runtime boundaries, unsafe object operations, Fastify validation and data exposure | [secure-code.md](references/secure-code.md) |
| Memory retention, concurrency, lifecycle, resource exhaustion and diagnostics | [resource-safety.md](references/resource-safety.md) |
| Dependencies, CI permissions, repository security, npm publishing and vulnerability response | [maintainer-security.md](references/maintainer-security.md) |
| Package artifacts, imports, public types and consumer compatibility | [core-toolchain](../core-toolchain/SKILL.md) |

Use official Node.js, Fastify, npm, GitHub and OpenSSF documentation linked in
these references. Verify version-dependent capabilities against the installed
or supported versions before changing policy or configuration.

For a defensive review, scope the affected inputs, state and authority;
inspect the actual implementation, callers and existing controls. Distinguish
confirmed defects from plausible risks and missing evidence. Report affected
locations, impact, priority, mitigation, validation and remaining uncertainty.
Use [core-testing](../core-testing/SKILL.md) for bounded, deterministic safety
regressions. Do not execute untrusted code or test against live third-party
systems. Keep sensitive findings and diagnostic artifacts private.

Recommendations and local skill instructions do not authorize dependency
installation, repository/account changes or publication. Coordinate fixes and
release impact through [core-release-management](../core-release-management/SKILL.md).
