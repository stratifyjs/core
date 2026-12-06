---
name: core-typescript
description: Change or diagnose Stratify Core's TypeScript boundaries, generic inference, mapped dependency types, builders, schema-derived types, overloads and emitted declarations without weakening consumer type safety.
---

# Core TypeScript

Reproduce compiler failures with `npm run typecheck` and inspect the failing
call site before changing a type. Determine whether the issue is inference,
variance, generic constraints, conditional extraction, narrowing or module
resolution. Prefer the smallest strict solution.

- Preserve inference from exact provider and adapter maps, TypeBox controller
  schemas and module tuples. Use `const` type parameters and mapped types to
  preserve keys and infer exposed values; use `Awaited` when resolving async
  values. Avoid broad annotations that erase the caller's literal types.
- Keep overloads consistent with their implementation and with valid consumer
  calls. Preserve the intended variance of callbacks and the framework
  markers `_prov`, `_mod` and `_adapter`. Do not casually remove or widen
  them to make unrelated types assignable.
- Keep strict mode; prefer `unknown` at unknown runtime boundaries and narrow
  it with guards. Types are not runtime validation. Keep assertions confined
  to boundaries where the implementation establishes the claimed invariant.
- Avoid introducing `any`, non-null assertions, broad casts or suppressions
  merely to silence the compiler. Existing `*Any` generic-erasure types and
  callback bivariance are deliberate; narrow and justify exceptions.
- Prefer explicit type-only imports for types. Preserve supported ESM/CJS
  package exports and declaration visibility.

Core uses the native TypeScript compiler for source/runtime-test checking and
declaration emit via tsdown. `tsd` uses its own compiler; success in one does
not imply success in the other. Check the installed versions before diagnosing
compiler incompatibilities; do not assume TypeScript 7 exposes the legacy
JavaScript compiler API.

Use `*.test-d.ts` tests with positive exact-type assertions and negative
assignability assertions. For public changes check the emitted declarations
(`src/public-api.test-d.ts` imports the built entrypoint), not only source
types. Review ESM and CommonJS consumer resolution when relevant. See
[core-testing](../core-testing/SKILL.md) for validation commands.
