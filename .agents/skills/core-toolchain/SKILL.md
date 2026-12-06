---
name: core-toolchain
description: Maintain Core's Node.js development and runtime behavior, TypeScript and tsdown builds, Biome configuration, npm dependencies and lockfile, and CI compatibility.
---

# Core Toolchain

Use this repository's manifest, lockfile, npm scripts and CI configuration as
the current toolchain contract. Run commands from the repository root.

## Development and build

- Develop with Node.js versions supported by installed tools and the CI matrix.
  At the TypeScript 7 migration the toolchain requires Node 22.18+, 24.11+
  or 26+. Distinguish build-tool requirements from supported package runtimes.
- Install reproducibly with `npm ci --ignore-scripts`, keeping the committed
  lockfile enabled. Do not run arbitrary dependency installation scripts.
- Native TypeScript 7 and tsdown build from `src/index.ts` for ES2022 and
  emit ESM, CommonJS and accompanying declarations in `dist/`. Preserve
  package export paths and both module formats. Do not hand-edit outputs.
- `npm run typecheck` checks source and runtime tests; `tsd` independently
  checks declarations using its own compiler. Do not remove either check
  until an intentional migration preserves the guarantees.
- Biome owns formatting, linting and import organization (double quotes,
  semicolons, trailing commas). Run `npm run lint:fix` or
  `npm run format` when appropriate; keep suppressions narrow and justified.
  Do not replace the tooling for an unrelated change.

## Dependency or CI changes

Check the registry and upstream changelogs for the proposed stable versions,
Node support, TypeScript compiler API compatibility and peer requirements.
Prefer compatible stable releases over preview/nightly dependencies unless
there is a demonstrated need.

Update dependencies and the committed lockfile together only in scope.
Verify a fresh `npm ci --ignore-scripts`, the CI Node matrix and cross-platform
optional dependencies as relevant. Review `npm audit` for runtime and dev
dependencies separately; do not force incompatible audit fixes. Document any
remaining findings and constraints. Maintain least-privilege CI permissions
and avoid adding unreviewed actions or executable dependencies.

Verify builds and tests with [core-testing](../core-testing/SKILL.md). For
package/build changes inspect `npm pack --dry-run --ignore-scripts` and check
ESM import, CommonJS require and declarations in a clean consumer when needed.
Do not publish to test a local build.

## Async behavior and test diagnosis

Preserve promise caching and async error propagation. If tests hang, inspect
their resource ownership (Fastify, sockets, timers, subprocesses) and await
cleanup; do not hide leaks with forced process exit or arbitrary delays.
Reproduce flaky cases with the focused runtime test command and distinguish
test runner failures from actual assertion failures. Keep worker budgets
bounded and coverage measurement consistent.
