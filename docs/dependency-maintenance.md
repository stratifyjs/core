# Development dependency maintenance

## Coverage dependency override

The root development tooling uses c8 12.0.0. As of 2026-12-06 its
test-exclude 8.0.0 dependency still requested glob 13 and minimatch 10.
The npm registry audit reported four moderate development findings
(including transitive advisories on those two packages) and no production
findings. The root already used glob 15.0.0 with minimatch 11.0.10, which
were not affected according to that audit.

The version-scoped `test-exclude@8.0.0` override uses the reviewed fixed
major versions of glob and minimatch rather than downgrading c8. Both
newer versions provide the CommonJS APIs used by test-exclude: `glob`,
`glob.sync` and `minimatch`. Their Node engine requirements are compatible
with Core's development toolchain. Neither package is added to the runtime
dependency tree.

Validation on Node 24.18.0 / npm 11.16.0:

- A clean `npm ci --ignore-scripts` resolves both dependencies to the
  intended versions, and `npm ls --all` succeeds.
- Synchronous and asynchronous coverage source selection match the
  previous dependency tree on this checkout.
- The existing runtime, type, coverage and lint checks pass without
  changing coverage thresholds.
- Production and full-tree npm audits report zero known findings.

Because the override crosses test-exclude's declared major ranges, retain
it only while needed. When updating c8 or test-exclude, review their
dependency ranges and upstream releases, remove the override once the
new lockfile resolves unaffected dependencies without it, and rerun
coverage selection, full validation, both audits and signature checks.
The CI operating-system and Node-version matrix remains necessary for
compatibility beyond the local validation environment.

See the [npm overrides documentation](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#overrides).
