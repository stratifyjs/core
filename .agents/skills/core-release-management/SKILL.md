---
name: core-release-management
description: Assess Core consumer compatibility, SemVer and secure release readiness; prepare or publish releases only with authorization.
---

# Release management

Assess every change against the latest published API, including unreleased
work. Check registry version/dist-tags for distributed changes; flag unknown
baselines. Consider runtime, public types, imports, dependencies/Node support,
diagnostics, scope and lifecycle.

- Stable API: patch for compatible fixes, minor for features/deprecations,
  major for incompatible behavior/types. Docs/skills/tests alone usually need
  no release.
- Pre-1.0: follow project policy; disclose breaks and prefer a new minor line
  over a silent patch. Use 1.0.0 when intentionally stabilizing the API.

Report recommended version or defer, reason, migration and readiness.
Respect existing release plans; never bump automatically.

Authorized preparation: confirm package/version/branch/dist-tag, verify version
is unused, update manifest/lockfile and migration notes, run
[full checks](../core-testing/SKILL.md), inspect pack contents, dual-format
exports and declarations, and assess independent docs/CLI compatibility.
Use [package quality](../core-toolchain/references/package-quality.md) for the
consumer artifact and [maintainer security](../core-security/references/maintainer-security.md)
for publishing controls, dependency risk and coordinated security releases.

Publishing requires separate maintainer authorization. Verify exact target,
contents and successful checks; follow established publishing flow and verify
registry state before retrying. Never publish, tag or deploy other projects
automatically.
