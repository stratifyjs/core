# Secure Node.js and Fastify code

## Trust and runtime boundaries

- Distinguish application-authored definitions from external data. A public
  TypeScript type does not validate JavaScript inputs. Validate external data
  at its owning boundary with schemas or `unknown` and appropriate guards.
  Check lengths, ranges, shape and allowed values before allocating resources.
- Avoid indiscriminate deep merges or dynamic property writes using untrusted
  keys. For internal dictionaries, consider `Map`, null-prototype objects and
  `Object.hasOwn` where appropriate. Retain public object semantics and validate
  configuration according to its documented contract; do not ban valid names
  or change dependency resolution as an incidental hardening measure.
- Treat inputs as data, never executable code or shell fragments. If a feature
  genuinely needs filesystem or process access, keep its authority narrowly
  scoped, use a fixed executable and separate arguments rather than a shell,
  and use sound path containment (including symlinks where relevant). These
  capabilities are not part of Core's normal responsibilities.
- Prefer initialized `Buffer.alloc` when allocating bytes, after validating
  sizes. Do not expose partially initialized buffers. Be explicit about
  copies versus shared byte views at ownership boundaries. Use maintained
  Node.js and native APIs; avoid new native dependencies without a clear need.
- Keep credentials, request bodies, full configuration and internal state out
  of diagnostics by default. Do not serialize arbitrary provider values or
  errors into HTTP responses. Preserve Core's typed errors and Fastify's error
  handling; redact sensitive fields at the application/logging boundary.

## Core's boundary with Fastify

- Only compile trusted schema definitions. Fastify's validation and
  serialization perform code generation; accepting schemas as request data
  is not safe. Preserve schema validation and response serialization, and
  keep expensive I/O out of initial validation (use lifecycle hooks after
  validation for application logic).
- Do not weaken parser protections, body limits, timeouts or caller-provided
  server settings when forwarding configuration or wrapping routes. Keep
  proxy trust, rate limits, authentication, authorization and deployment
  policy with the application. Document relevant Fastify controls rather
  than silently choosing incompatible defaults for every consumer.
- Preserve registered provider identity, the container per application,
  module-local binding and Fastify's scope. Request-specific data must not
  leak into another request or application through shared framework state.
  Do not introduce an HTTP interface to unrestricted provider resolution or
  expose the full Fastify instance through a new adapter API.
- Keep the adapter's runtime restriction and TypeScript surface consistent;
  it constrains the supported API, not malicious in-process plugins. Node's
  permission model is also an operator-controlled safeguard for trusted code,
  not a sandbox for hostile dependencies. Do not use `node:vm` as a security
  sandbox or change process-wide flags from a library.

## Official references

- [Node.js security best practices](https://nodejs.org/en/learn/getting-started/security-best-practices)
- [Node.js Buffer API](https://nodejs.org/api/buffer.html)
- [Node.js child process API](https://nodejs.org/api/child_process.html) and [VM limitations](https://nodejs.org/api/vm.html)
- [Node.js Permission Model and limitations](https://nodejs.org/api/permissions.html)
- [Fastify validation and serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/)
- [Fastify factory options](https://fastify.dev/docs/latest/Reference/Server/)
- [Fastify encapsulation](https://fastify.dev/docs/latest/Reference/Encapsulation/)
