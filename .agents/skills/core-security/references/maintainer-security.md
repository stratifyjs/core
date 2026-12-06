# Open-source maintainer and supply-chain security

Review the current manifest, lockfile, workflows, security policy and available
repository settings for the affected task. Do not infer enabled remote controls
from a checked-in workflow or claim that a missing local file proves a control
is disabled. Treat changes to security or publication settings as separate,
maintainer-authorized operations.

## Dependencies and build trust

- Before introducing or updating a dependency, justify its need and verify
  the exact package identity, registry/source, license, maintenance, upstream
  release and security policy. Review direct and transitive lockfile changes,
  resolved origins, integrity metadata and unexpected install scripts. A
  published tarball may differ from its source repository; verify the artifact
  rather than relying on a familiar repository name. Do not execute an
  unreviewed package or `npx` tool merely to inspect it.
- Use Core's committed lockfile and `npm ci --ignore-scripts`; run reviewed
  project build/test scripts explicitly. Skipping lifecycle scripts does not
  make imported dependencies or explicitly executed scripts safe. Use isolated
  builds with no publication credentials. The library lockfile pins Core's
  own dependency tree, not the transitive dependency tree of its consumers.
- For dependency changes or audits, check known advisories with `npm audit`
  (`--omit=dev` for the runtime view; `--include=dev` for the full tree).
  Include development-tool risk to builds/releases. Record affected paths,
  severity, exposure, available compatible fixes and unresolved findings.
  Audit contacts the configured registry; respect offline/private-data
  constraints. `npm audit fix` modifies dependencies, not just a report. Do
  not use forced upgrades or suppress alerts just to clear a gate; assess
  reachability, compatibility and urgency. An audit without findings does not
  establish absence of vulnerabilities or malicious packages.
- Consider install-script allowlists, release-age policies and signature or
  provenance verification (`npm audit signatures`) where the chosen npm version
  and workflow support them. Verify current npm documentation, compatibility
  and an approved path for urgent security updates; do not weaken existing
  checks automatically. Generate an SBOM with `npm sbom` when the release or
  baseline requires it; distinguish the resolved build tree from the library's
  declared and shipped dependencies.

## GitHub repository and CI

- Use strong maintainer authentication (2FA, preferably phishing-resistant),
  least-privilege collaborators, protected default/release branches and tags,
  review and required checks appropriate to the project. Protect workflow and
  dependency changes as security-sensitive code.
- Default workflow tokens to read-only or no permissions; grant only the
  required permissions to the job that needs them. Pin third-party actions
  to reviewed full commit SHAs or use supported workflow dependency locking
  for covered actions. Pin calls to reusable workflows to full commit SHAs
  even when using a lockfile. Review their updates and avoid persisting
  checkout credentials when Git writes are unnecessary.
- Keep pull-request tests unprivileged, without publish credentials or write
  access. Do not run untrusted contributions in privileged `pull_request_target`
  or `workflow_run` jobs. Do not interpolate untrusted event data into scripts;
  pass it as data. Separate trusted release workflows and artifacts from PR
  builds; prefer clean, uncached release builds. Do not depend on automatic log
  redaction to protect secrets.
- Review Dependabot alerts and update PRs (including Actions), dependency
  review, CodeQL/code scanning and secret scanning/push protection where
  available. Use evidence and explicit review for dependency updates; do not
  blindly auto-merge or dismiss findings. Verify scanner scope and limitations.
- Use the versioned OpenSSF OSPS Baseline for controls appropriate to project
  maturity; record the version, level and evidence if assessing conformance.
  Core already has a Scorecard workflow; inspect it and its results rather than
  adding another scanner blindly. Scorecard measures practices, not proof of
  secure code or full baseline compliance.

## npm publishing and vulnerability response

- For authorized release workflows, prefer npm trusted publishing (OIDC) over
  persistent write tokens. Verify the supported runner/npm/Node versions,
  exact package, repository, workflow, environment and approved publish job.
  Grant publishing OIDC (`id-token: write`) only to jobs that need it.
  Require 2FA for maintainers; consider staged publishing with human approval
  where supported. Verify trusted publishing works before restricting token
  access or revoking old credentials; do not make account changes yourself
  without authorization. Use narrowly scoped read-only credentials if private
  dependencies genuinely require them.
- Build from reviewed source in a trusted clean environment, verify the
  artifact and test it as described in [package quality](../../core-toolchain/references/package-quality.md).
  Preserve provenance when supported; attestations establish origin, not code
  safety. Follow [release management](../../core-release-management/SKILL.md)
  for authorization, compatibility and registry verification.
- Maintain a `SECURITY.md` with supported versions, private reporting channel
  and response expectations. Prefer GitHub private vulnerability reporting or
  the documented private channel; keep sensitive details out of public issues
  and artifacts before coordinated disclosure. Confirm affected versions,
  agree a patch/advisory timeline, validate the fix and coordinate a release
  with maintainers and downstream stakeholders when appropriate. Do not send
  reports, publish advisories, rotate credentials or release packages without
  authorization. For suspected credential compromise, promptly recommend
  revocation/rotation and investigation; do not expose the credential.

## Official references

- [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) and [lockfile](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/)
- [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/), [npm configuration](https://docs.npmjs.com/cli/v11/using-npm/config/) and [npm SBOM](https://docs.npmjs.com/cli/v11/commands/npm-sbom/)
- [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use)
- [GitHub Actions dependency locking](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles)
- [GitHub repository security](https://docs.github.com/en/code-security/getting-started/quickstart-for-securing-your-repository) and [dependency review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review)
- [OpenSSF OSPS Baseline](https://baseline.openssf.org/) and [Scorecard](https://scorecard.dev/)
- [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/), [2FA](https://docs.npmjs.com/requiring-2fa-for-package-publishing-and-settings-modification/) and [provenance](https://docs.npmjs.com/generating-provenance-statements/)
- [OpenSSF coordinated vulnerability disclosure for maintainers](https://oss-vulnerability-guide.openssf.org/maintainer-guide.html)
