# Memory, concurrency and resource ownership

JavaScript garbage collection does not dispose of external resources or
prevent memory retention. Review resource use when a change affects creation,
resolution, registration, callbacks, caching, shutdown or input-driven work.

## Ownership and bounds

- Identify the owner, lifetime and cleanup path of acquired resources. Release
  owned resources on success, partial initialization failure and shutdown as
  applicable. Await cleanup and handle rejections. Do not close a caller-owned
  Fastify instance or dispose of application-owned values outside the public
  lifecycle contract. Preserve the distinction between Core's resources and
  provider-owned resources.
- Propagate failures through the documented APIs and lifecycle hooks. Do not
  install global exception/rejection/signal handlers to suppress errors or call
  `process.exit()` from library code. Process supervision belongs to the host.
- Keep provider initialization lazy and its promise cached per resolved
  provider and container. Preserve concurrent resolution, rejected-promise
  semantics and module-local bindings; a security fix must not silently change
  cache identity or lifetime. Avoid process-global caches and strong references
  that outlive their owner; a `WeakMap` alone does not establish collectability.
- Keep per-request closures and context out of long-lived framework state.
  Remove listeners, cancel timers, close streams/handles and release any
  abort listeners when their owner finishes. Do not hide leaks by raising
  listener limits or forcing process exit.
- Bound input-driven collection sizes, recursion depth, queue lengths,
  concurrency and work per operation where relevant. Keep trusted finite DI
  graph traversal distinct from request-driven work. Preserve documented
  behavior when handling repeated nodes, cycles or deep graphs; avoid extra
  graph passes or retaining traversal state longer than needed.
- Avoid synchronous expensive CPU/I/O on request paths. Async APIs alone do
  not bound work or memory. For owned cancellable work, propagate an
  `AbortSignal` where supported and settle/clean up on all outcomes; a timeout
  around a promise does not itself cancel the underlying operation.
- For streams, prefer `pipeline` with error handling and cancellation when
  applicable, respect `write()` backpressure, and bound total bytes separately
  from the stream's buffering threshold. Avoid buffering entire unbounded
  inputs.

## Validate with evidence

- Prefer deterministic regressions over exact heap-size assertions: exercise
  independent applications/containers, concurrent resolutions, failed
  initialization, repeated creation and close, and resource cleanup applicable
  to the changed behavior. Count creations/disposals or verify listener
  removal rather than hoping the garbage collector runs at a specific time.
- If a leak or growth trend needs measurement, use an isolated disposable
  process with synthetic data, warm up, then repeat the same ordinary workload
  and compare trends after equivalent lifecycle completion. Observe
  `process.memoryUsage()` (`heapUsed`, `rss`, `external`, `arrayBuffers`) and
  resources keeping the event loop alive via `process.getActiveResourcesInfo()`
  when supported. This does not enumerate all retained objects. Rising RSS
  alone is not proof of a JavaScript heap leak; GC and allocator behavior can
  vary. For latency concerns, use `monitorEventLoopDelay()` from
  `node:perf_hooks` and disable the monitor after measurement.
- Use heap profiles or snapshots locally only when needed to identify retained
  objects. Snapshots can pause the process, require substantial extra memory
  and contain sensitive data. Do not capture production heaps without a
  separate safe plan; do not commit or share raw diagnostics. Increasing the
  heap limit is not evidence that a leak has been fixed.
- Use the existing [Node runtime skill](../../node/SKILL.md) for relevant runtime
  mechanics and [Core testing](../../core-testing/SKILL.md) for validation.
  Keep workloads bounded and close all test resources.

## Official references

- [Node.js memory diagnostics](https://nodejs.org/en/learn/diagnostics/memory)
- [Understanding and tuning memory](https://nodejs.org/en/learn/diagnostics/memory/understanding-and-tuning-memory)
- [Heap snapshot precautions](https://nodejs.org/en/learn/diagnostics/memory/using-heap-snapshot)
- [Node.js process API](https://nodejs.org/api/process.html)
- [Node.js performance measurement API](https://nodejs.org/api/perf_hooks.html)
- [Node.js event loop and worker pool](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop)
- [Node.js stream backpressure](https://nodejs.org/en/learn/modules/backpressuring-in-streams) and [stream API](https://nodejs.org/api/stream.html)
- [Fastify lifecycle](https://fastify.dev/docs/latest/Reference/Lifecycle/) and [hooks](https://fastify.dev/docs/latest/Reference/Hooks/)
