---
name: core-testing
description: Validate Stratify Core changes with node:test integration and unit tests, tsd declaration tests, coverage gates, error assertions and appropriate build and lint checks.
---

# Core Testing

Place runtime tests next to their implementation as `*.test.ts` using
`node:test`, and declaration tests as `*.test-d.ts` using `tsd`. Use the
public factories and real Fastify registration/injection for integration
behavior. Use small deterministic provider fakes where needed.

## What to verify

- Add a regression covering the reported failure, and relevant success,
  boundary and error cases. Assert observable behavior, not incidental
  implementation calls. For a public factory or type change, test runtime
  behavior and generic inference as applicable.
- For DI and module changes, exercise relevant identity, overrides, contract
  bindings, isolation and concurrent resolution; for lifecycle changes
  exercise readiness and resource cleanup.
- Close every created Fastify instance and other owned resources even if a
  test assertion fails. Use per-test cleanup (`t.after` or `try/finally`).
  Do not share mutable application state between tests or use external
  services when a deterministic local fixture suffices.
- Use `expectType` and `expectError` from tsd to test valid inference and
  invalid consumer calls. Keep the public export regression tests against
  the built interface.

## Framework errors

Define internal constructors in `src/errors.ts` using `@fastify/error`,
unique `STRATIFY_ERR_*` codes, typed format arguments and the appropriate base
error type. Preserve descriptive diagnostics, error metadata and inheritance
unless intentionally changing the contract. Keep constructors out of public
barrels and let application and Fastify errors propagate unchanged.

Add an independent case to `src/errors.test.ts` for every constructor:
code, formatted message, name, status code and base class inheritance.
In behavioral tests, assert the expected error instance when arguments are
known, or match the code and dynamic message. Avoid tautological assertions
that only reproduce the implementation's formatting.

## Commands

From the repository root:

```sh
# Focused runtime regression while iterating
node --import tsx/esm --test src/path/to/file.test.ts

# Build, native type checking, runtime suite with c8 coverage, and tsd
npm test

# Biome formatter, linter and import organization checks
npm run lint

# Build ESM, CJS and declaration bundles explicitly when changing package API
npm run build
```

Run `npm test` and `npm run lint` before handing off source or tooling changes;
also inspect emitted files when changing exports, declarations or packaging.
`scripts/run-tests.js` discovers runtime tests; verify that actual cases ran,
not merely that the process exited successfully. Preserve existing test,
coverage and compiler gates.

For documentation or skill-only changes, validate links, referenced paths,
examples and skill frontmatter instead of running unrelated runtime suites.
Report completed, failed and skipped checks accurately.
