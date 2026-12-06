---
name: typescript-magician
description: Resolve advanced TypeScript compiler errors or design complex generics, conditional and mapped types, inference, narrowing, overloads, utility types, or opaque IDs. Do not use for routine annotations.
---

# Advanced TypeScript

First reproduce the relevant compiler error with the repository's typecheck command when one exists. Identify the inference, constraint, variance, or boundary problem before changing types. Prefer the smallest strict solution, avoid `any`, preserve runtime validation, and confirm affected call sites still compile.

Core uses the native Go compiler from the stable TypeScript 7 package
(`npm run typecheck`), while tsd uses its own compiler. Run both checks and
test the emitted declarations. Do not assume the legacy JavaScript compiler
API is available or download an alternative compiler.

Read only the references matching the problem:

| Concern                                                       | Read                                                                                                                                                                                                      |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Diagnose a compiler error                                     | [error-diagnosis.md](rules/error-diagnosis.md)                                                                                                                                                            |
| Generic constraints, inference, or builders                   | [generics-basics.md](rules/generics-basics.md), [deep-inference.md](rules/deep-inference.md), or [builder-pattern.md](rules/builder-pattern.md)                                                           |
| Conditional extraction or type-level string/object transforms | [conditional-types.md](rules/conditional-types.md), [infer-keyword.md](rules/infer-keyword.md), [template-literal-types.md](rules/template-literal-types.md), or [mapped-types.md](rules/mapped-types.md) |
| Narrowing, overloads, or branded identifiers                  | [type-narrowing.md](rules/type-narrowing.md), [function-overloads.md](rules/function-overloads.md), or [opaque-types.md](rules/opaque-types.md)                                                           |
| Runtime-value-derived or standard utility types               | [as-const-typeof.md](rules/as-const-typeof.md), [array-index-access.md](rules/array-index-access.md), or [utility-types.md](rules/utility-types.md)                                                       |

Explain type-system tradeoffs when they materially affect maintainability or inference. Add type tests when behavior would otherwise be fragile.
