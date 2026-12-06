---
name: core-toolchain
description: Maintain Core's native TypeScript, tsdown, Biome, npm package quality, dependencies, Node.js support and CI.
---

# Core toolchain

- Follow the manifest, lockfile and CI matrix. Development tools currently
  require Node 22.18+, 24.11+ or 26+; distinguish tooling from runtime support.
- Use `npm ci --ignore-scripts` for reproducible installs. Only update
  dependencies/lockfile intentionally; review packages before running scripts.
- Use stable native Go TypeScript (7+, the `typescript` package):
  `npm run typecheck` invokes its local `tsc`. Do not assume the legacy JS
  compiler API exists or fetch an alternate compiler. `tsd` has its own
  compiler; keep both checks.
- tsdown builds ES2022 ESM, CommonJS and declarations from `src/index.ts`.
  Preserve package exports, configured import resolution and tsx for tests.
  Native compilation is not Node runtime type stripping. Never edit `dist/`.
- Biome owns formatting, lint and imports. Use `npm run lint:fix` and
  `npm run format` as appropriate; justify narrow suppressions.

For dependency upgrades check stable upstream releases, Node/peer support,
compiler compatibility, and cross-platform optional dependencies. Verify a
fresh install and audit runtime/dev dependencies separately; do not force
incompatible fixes. Report residual findings. For supply-chain and CI changes,
apply [maintainer security](../core-security/references/maintainer-security.md).

For package metadata, builds, distribution or consumer compatibility, read
[package quality](references/package-quality.md). Inspect the tarball and test
the public ESM/CJS and type entry points in a clean consumer as appropriate.
Validate with [core-testing](../core-testing/SKILL.md); never publish to test a build.
