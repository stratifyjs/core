# AGENTS

This repository is `@stratify/core`, a TypeScript-first dependency injection
and composition layer over Fastify 5. Preserve Fastify's encapsulation and
lifecycle, and the public ESM, CommonJS and TypeScript API at `src/index.ts`.

Work from the repository root. Preserve unrelated changes; never commit
secrets or generated `dist/`, `coverage/` or `node_modules/`. Do not weaken
tests or type checking to make changes pass. Commit, push and publish only
when requested.

## Skill router

Read the applicable local skills before implementing a change. Load only
relevant guidance; all paths work in a standalone clone.

| Task | Skill |
| --- | --- |
| Starting work, branches, commits or pull requests | [core-git-workflow](.agents/skills/core-git-workflow/SKILL.md) |
| Framework design, DI, providers, modules, bindings or public APIs | [stratify-core](.agents/skills/stratify-core/SKILL.md) |
| Fastify registration, controllers, hooks, adapters or installers | [core-fastify](.agents/skills/core-fastify/SKILL.md) |
| Type safety, inference, generics or declarations | [core-typescript](.agents/skills/core-typescript/SKILL.md) |
| Tests, coverage, framework errors and validation | [core-testing](.agents/skills/core-testing/SKILL.md) |
| Node.js, dependencies, builds, linting or CI | [core-toolchain](.agents/skills/core-toolchain/SKILL.md) |
| Compatibility, versioning and releases | [core-release-management](.agents/skills/core-release-management/SKILL.md) |

For every change, use the Git, testing and release skills; for source changes
also load the framework skill. Keep skills consistent with intentional changes.
