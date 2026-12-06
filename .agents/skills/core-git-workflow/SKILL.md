---
name: core-git-workflow
description: Start and manage a scoped Core contribution safely, choose a task branch, prepare Angular-convention commits, and review a pull request without disturbing unrelated work.
---

# Core Git workflow

## Start work

Inspect the branch, worktree, staged diff and configured remotes. Confirm the
task and whether to create a fresh branch or continue on the current branch
before editing. A user's existing explicit branch choice is sufficient.
For a new branch, prefer a fresh descriptive branch based on up-to-date
upstream main (or the intended release branch). Forks and contributors may
have different remote names: inspect them, do not assume `origin` is upstream.
Use fast-forward-only updates and preserve unrelated local changes. Never
automatically stash, discard, reset, overwrite or force-push.

## Commits and pull requests

When asked to commit, use Angular convention `type(scope): imperative summary`
without a final period. Examples:

- `fix(providers): preserve dependency names during overrides`
- `feat(modules): expose typed module composition`
- `docs(core): clarify contributor guidance`

Use a `BREAKING CHANGE:` footer with impact and migration instructions for
incompatible changes. Use meaningful scopes and types such as feat, fix,
refactor, perf, docs, test, build, ci and chore.

Run the applicable [checks](../core-testing/SKILL.md), inspect the staged
diff and `git diff --cached --check`, and stage only relevant authorized
files. Preserve unrelated staged and unstaged work. Never include credentials,
local configuration or generated outputs.

A contribution should explain its motivation, user-facing changes,
compatibility and validation. Link relevant issues when known.
Do not commit, push, open or merge pull requests, tag or publish unless
requested. Review [release impact](../core-release-management/SKILL.md) at
handoff.
