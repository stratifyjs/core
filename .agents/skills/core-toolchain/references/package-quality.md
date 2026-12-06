# npm library quality and consumer compatibility

Treat the built tarball as the product, not the source checkout. Core publishes
ESM, CommonJS and TypeScript declarations from `src/index.ts`. Preserve the
supported public entry points and do not change packaging for unrelated work.

## Manifest and compatibility

- Check the `files`, `exports`, `main`, `module`, `types`, `type`, license,
  repository and publish settings together. Explicit exports should expose
  intentional entry points only, and every target must exist in the tarball.
  Exports are an API boundary, not protection against hostile in-process code.
- Keep declarations aligned with runtime module format and export conditions.
  In particular, Node-aware TypeScript resolution distinguishes CJS and ESM
  declarations (`.d.cts`, `.d.mts`, or `.d.ts` under the appropriate `type`).
  Ensure type conditions precede their runtime fallbacks and `default` comes
  last in conditional exports. Verify actual emitted files and consumer
  resolution; do not widen the public API or change condition order blindly.
- Check dependencies of emitted JS and public declarations: runtime dependencies
  must be installed for consumers; tooling belongs in dev dependencies; peer
  dependencies describe compatible host integrations. Optional dependencies
  must have intentional behavior when unavailable. Do not mechanically change
  Fastify's dependency classification or pin all library dependency ranges.
  Avoid relying on hoisted undeclared dependencies or development-only modules.
- Consult the [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
  and upstream compatibility when reviewing supported versions. Distinguish
  the minimum consumer runtime from newer build-tool requirements. Ensure
  documented support, `engines` if declared, CI and actual consumer tests agree.
  Dropping a Node version, changing peer ranges or changing types is a
  potential compatibility change, not just maintenance.

## Verify what will ship

For a packaging change or authorized release, build and validate with the
existing scripts before inspecting the artifact:

```sh
npm test
npm run lint
npm pack --dry-run --ignore-scripts
```

`npm test` already includes the build and declaration tests. Inspect the
actual emitted package metadata, exports and declaration files. Core's `files`
allowlist targets `dist` (npm includes required metadata/readme/license too).
Check that tests, secrets, diagnostic dumps, unnecessary source files or
private config are absent; review source maps for unintended embedded content.

For changes affecting distribution, also pack with
`npm pack --ignore-scripts --pack-destination <temporary-directory>` and test
the tarball in a fresh, disposable consumer outside the source repository.
With installation authorization, install the local tarball using
`npm install --ignore-scripts <absolute-tarball-path>` and resolve dependencies
normally. Avoid links to the working checkout or its `node_modules`.

- Exercise documented public imports via ESM (`.mjs`) and CommonJS (`.cjs`),
  including a representative creation/use/close cycle where applicable.
- Type-check public imports from `.mts` and `.cts` consumers with an appropriate
  Node-aware TypeScript module resolution mode; the repository's bundler
  resolution and `tsd` checks alone do not verify both installed entry points.
- Check for double loading or split identity in mixed ESM/CJS consumers where
  supported. Do not assume two generated builds share module state.
- Test the minimum supported runtime and relevant platform/optional dependency
  differences. Consumer installation must not require the framework's dev
  build toolchain. Report unsupported or unverified environments explicitly.

Use [maintainer security](../../core-security/references/maintainer-security.md)
for dependency trust, CI and publishing. Never publish a package to test it.

## Official references

- [Node.js package and conditional export semantics](https://nodejs.org/api/packages.html)
- [TypeScript module format and resolution](https://www.typescriptlang.org/docs/handbook/modules/reference.html)
- [npm package.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) and [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/)
