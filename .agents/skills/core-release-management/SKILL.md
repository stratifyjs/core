---
name: core-release-management
description: Assess consumer-visible compatibility and Semantic Versioning for Core changes, and prepare or publish a release only when explicitly authorized.
---

# Core releases

Assess package impact before handing off any change. Compare actual public
behavior with the most recent published version, not merely the current local
manifest, and consider known unreleased changes. For changes to distributed
code, verify the published baseline and dist-tags using read-only registry
metadata when available; flag uncertainty rather than guessing.

Consider runtime behavior, TypeScript inference and assignability, exports,
ESM/CJS loading, dependency and Node support, lifecycle, module scoping,
overrides, diagnostics and documented defaults. A compatible runtime change
can still break TypeScript callers.

| Impact (stable API) | Version |
| --- | --- |
| Compatible bug fix or performance improvement | Patch |
| Compatible new public feature or deprecation | Minor |
| Incompatible public behavior or types | Major |
| Documentation, tests, skills or tooling with no shipped effect | Normally no release |

Before 1.0.0, check project release policy rather than implying a stable API.
Communicate incompatible changes explicitly and prefer a new minor line
rather than a silent patch for pre-stable breaks. Recommend 1.0.0 only when
stabilizing the public API is intentional.

Report whether to release or defer, why, migration implications and readiness.
Respect an already agreed release plan; do not bump versions automatically.

## Release preparation (only when requested)

1. Confirm target version, branch, package and dist-tag; verify target version
   is unused and review changes since the last published release.
2. Document compatibility, breaking changes, migration and downstream effects.
   Update package and lockfile version together; avoid implicit commits/tags.
3. Run the full checks in [core-testing](../core-testing/SKILL.md). Inspect
   emitted ESM/CJS and declarations, pack contents and consumer installation
   as appropriate. Do not release after failed required validation.
4. Check public docs and downstream CLI/template compatibility. These are
   independently versioned projects and may not be present in a contributor's
   clone. Report follow-up work rather than silently changing other repos.

## Publishing (maintainer authorization required)

Preparation does not authorize publication. For an explicitly approved release,
verify package identity, exact version, dist-tag, contents and successful
checks; follow the established project publication process. If the process is
unknown, confirm it first. Verify the registry outcome after publication and
before retrying an uncertain publish. Do not automatically publish other
packages, push tags, alter dist-tags or deploy documentation.
