# Maintainer validation and releases

## CI and dependency review

CI uses the existing Node 22, 24 and 26 matrix on Linux, macOS and Windows.
Jobs install the committed lockfile using `npm ci --ignore-scripts`. Pull
request jobs do not persist checkout credentials or request repository write
permissions. Action references are pinned to reviewed full commit SHAs.
Dependabot opens update pull requests for review; CI does not auto-merge them.

All pull requests run validation, including documentation-only changes. This
keeps required checks available if branch protection is enabled. Configure the
repository's branch protection or rulesets to require:

- All nine matrix `Test (Node ..., ...)` checks.
- `Lint and package`.
- `Dependency audit and signatures`.
- `Dependency review` for pull requests.
- A human review of changes before merge, including dependency updates.

These settings must be confirmed by an authorized maintainer in GitHub; the
workflow alone does not enforce them. Keep rulesets and required check names
aligned with CI changes.

The audit job also runs weekly on the default branch as advisories evolve.
Both production and full-tree audits fail on any known advisory of low severity
or above. Registry-signature verification fails on invalid or missing expected
signatures; available attestations are also verified. These checks are evidence
of currently reported advisories and artifact origin, not a guarantee that all
dependencies are safe.

If a finding cannot be remediated immediately, review the affected dependency
paths, exposure, fix availability and mitigations. Document the residual risk
and a review/expiry date for maintainer approval. The current policy has no
exceptions; do not use blanket severity suppression, force audit fixes,
unchecked overrides or `continue-on-error` to make checks green. A necessary
exception would require a separately reviewed explicit change to that policy.

See [development dependency maintenance](dependency-maintenance.md) for the
current coverage-tool override.

## Release checks

Prepare and publish only after specific maintainer authorization, from a
reviewed clean checkout of the intended release commit. Repeat checks in a
trusted environment independent of pull request artifacts or caches:

```sh
npm ci --ignore-scripts --no-audit
npm test
npm run lint
npm audit --omit=dev --audit-level=low
npm audit --include=dev --audit-level=low
npm audit signatures
npm run test:package
npm pack --dry-run --ignore-scripts
```

`npm run test:package` builds and packs Core, checks the artifact's file list,
installs the tarball in a disposable consumer without lifecycle scripts, runs
ESM and CommonJS application creation/readiness/closure, and checks the
published declarations from `.mts` and `.cts` consumers in both Node16 and
NodeNext modes. The temporary consumer resolves dependencies from the registry
and is removed afterwards; this check requires registry access.

Stop on any failure and assess compatibility with the last published version.
Review the exact tarball contents and metadata, and verify the intended version
and dist-tag before any publishing action. Keep the install-script safeguard
in `.npmrc`: it also means the manifest's `prepublishOnly` hook is not a
reliable substitute for this explicit release validation.

For an authorized automated release, prefer npm
[trusted publishing](https://docs.npmjs.com/trusted-publishers/) with OIDC.
The current npm requirements include CLI 11.5.1+ and Node 22.14+ (Core's own
development toolchain may need newer versions). Use a supported hosted runner,
an explicitly configured trusted workflow/package/environment, human release
approval and an `id-token: write` permission only for the publishing job.
Never provide publish credentials to CI or pull requests. Verify trusted
publishing before removing existing publishing access; account, environment,
2FA and repository settings are separate maintainer operations.

References:
[GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use),
[npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/),
[npm registry signatures](https://docs.npmjs.com/verifying-registry-signatures).
