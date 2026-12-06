---
name: core-git-workflow
description: Choose a Core contribution branch and prepare scoped Angular-style commits and pull requests safely.
---

# Core Git workflow

- Inspect branch, status, staged changes and remotes before edits. Confirm
  task branch or current branch; an explicit existing choice suffices. Base
  new branches on updated upstream main (or release branch), respecting forks
  and fast-forward-only updates. Never auto-stash, reset, discard or force-push.
- When authorized, stage only relevant files, run applicable
  [checks](../core-testing/SKILL.md), and review the staged diff and
  `git diff --cached --check`.
- Commit as `type(scope): imperative summary` (no final period), e.g.
  `fix(providers): preserve dependency names`. Use Angular types; document
  incompatible changes with a `BREAKING CHANGE:` footer and migration.
- PRs explain motivation, compatibility, tests and related issues.
  Do not commit, push, open/merge PRs or tag without authorization.
