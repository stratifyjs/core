---
name: core-testing
description: Test Core behavior, public inference, errors, resource lifetimes, coverage and package output with node:test, Fastify and tsd.
---

# Core testing

- Put `*.test.ts` (node:test) and `*.test-d.ts` (tsd) beside the implementation.
  Reproduce bugs before fixing when practical. Test observable contracts,
  including failures and boundaries, not incidental implementation details.
- Use deterministic independent unit tests; use real public factories and
  `app.inject()` for integration. Prefer provider fakes over mocking internals.
  Cover affected identity, scope, overrides, concurrency and lifecycle.
- Register cleanup when resources are acquired (`t.after` or `try/finally`).
  Close every Fastify instance, even on failure; avoid shared mutable state,
  unnecessary sockets, sleeps and forced exits.
- For lifecycle, concurrent resolution, caching or memory changes, read
  [resource safety](../core-security/references/resource-safety.md). Test
  ownership, isolation and cleanup with bounded deterministic regressions;
  use disposable processes for memory diagnostics, not fragile GC assertions.
- Assert positive inference and rejected calls with `expectType`/`expectError`.
  Keep `src/public-api.test-d.ts` testing the emitted interface.
- Define framework errors in `src/errors.ts` with `@fastify/error`, typed
  arguments, unique `STRATIFY_ERR_*` codes and appropriate inheritance.
  Preserve messages/metadata and propagate application/Fastify errors unchanged.
  Each constructor needs an independent case in `src/errors.test.ts` asserting
  code, name, message, status and base class. Behavioral tests assert the
  expected instance or code and dynamic message.

## Validation

From the repository root:

```sh
node --import tsx/esm --test src/path/to/file.test.ts # focused regression
npm test # build, native typecheck, c8 runtime tests and tsd
npm run lint # Biome
```

Run both full checks before completing source/tooling changes. For public API
or package changes also inspect `npm run build` output. Verify tests actually
ran; never relax coverage or assertions. For docs/skills, validate links,
paths and skill frontmatter instead. Report failures and skipped checks.
