# AGENTS

`@stratify/core` composes Fastify 5 with typed dependency injection. Preserve
Fastify semantics and the public API in `src/index.ts`.

Work from the repository root. Preserve unrelated work; never commit secrets
or generated artifacts. Do not weaken tests or types. Commit, push, publish or add
dependencies only when authorized.

## Skill router

Read the matching local skills and only the references needed.

| Task | Skill |
| --- | --- |
| Branches, commits, contributions | [core-git-workflow](.agents/skills/core-git-workflow/SKILL.md) |
| Framework design, DI, modules and public APIs | [stratify-core](.agents/skills/stratify-core/SKILL.md) |
| Security-sensitive code, memory/resource safety, dependency and maintainer security | [core-security](.agents/skills/core-security/SKILL.md) |
| Testing, coverage, errors and resource regressions | [core-testing](.agents/skills/core-testing/SKILL.md) |
| Builds, npm package quality, dependencies, Biome and CI | [core-toolchain](.agents/skills/core-toolchain/SKILL.md) |
| Compatibility and releases | [core-release-management](.agents/skills/core-release-management/SKILL.md) |
| Fastify internals and lifecycle | [fastify-best-practices](.agents/skills/fastify-best-practices/SKILL.md) |
| Node.js runtime and async behavior | [node](.agents/skills/node/SKILL.md) |
| Advanced TypeScript and inference | [typescript-magician](.agents/skills/typescript-magician/SKILL.md) |
| Meaningful engineering changes, design decisions and debugging insights | [engineering-mentor](.agents/skills/engineering-mentor/SKILL.md) |

Use Git guidance before edits, architecture and testing guidance for code
changes, and assess release impact at handoff. Core contracts and scripts
take precedence over generic examples; ignore application-only guidance.
Apply security guidance when a change affects trust boundaries, resource
ownership, dependencies, CI or publication; review only the relevant concerns.
Preserve imported skills except necessary compiler alignment.
