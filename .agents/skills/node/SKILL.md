---
name: node
description: Handle Node.js runtime concerns such as native TypeScript stripping, streams and backpressure, shutdown, caching, logging, profiling, or flaky and stuck node:test processes. Do not use for routine domain or frontend edits.
---

# Node.js Runtime

Read only the references matching the runtime problem.

| Concern                                                      | Read                                                                                                                                          |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Native TypeScript stripping, modules, or import resolution   | [typescript.md](rules/typescript.md) and optionally [modules.md](rules/modules.md)                                                            |
| Async behavior or error propagation                          | [async-patterns.md](rules/async-patterns.md) or [error-handling.md](rules/error-handling.md)                                                  |
| Streams, CSV/ETL, large files, or backpressure               | [streams.md](rules/streams.md)                                                                                                                |
| Repeated work or concurrent-request deduplication            | [caching.md](rules/caching.md)                                                                                                                |
| Graceful process termination                                 | [graceful-shutdown.md](rules/graceful-shutdown.md)                                                                                            |
| Flaky or non-exiting `node:test` suites                      | [flaky-tests.md](rules/flaky-tests.md), [stuck-processes-and-tests.md](rules/stuck-processes-and-tests.md), or [testing.md](rules/testing.md) |
| Performance diagnosis                                        | [profiling.md](rules/profiling.md) or [performance.md](rules/performance.md)                                                                  |
| Logging, environment configuration, or dependency inspection | [logging.md](rules/logging.md), [environment.md](rules/environment.md), or [node-modules-exploration.md](rules/node-modules-exploration.md)   |

Follow repository scripts and configuration before generic examples. Add a dependency only when the task requires it and the user has authorized installation.

Core uses native Go TypeScript 7 via the local `typescript` package, tsdown builds and tsx tests. Follow [core-toolchain](../core-toolchain/SKILL.md) and [core-testing](../core-testing/SKILL.md) instead of changing its compiler or runtime import conventions. Test runner success must include actual case evidence, not just subprocess exit codes. Keep CI and local worker budgets bounded; disable Node compile cache for coverage.
