---
name: fix-issues
description: >-
  Fetches open GitHub issues labeled auto-fixable from AI PR Review, applies
  minimal verified local fixes with regression tests, and opens PRs.
---

# /fix-issues — Local Auto-Fix for AI Review Issues

## Steps

### Phase 1: Fetch Open Issues

1. Query open `auto-fixable` issues via `gh`:
   ```bash
   gh issue list --label "auto-fixable" --state open --json number,title,body,labels --limit 10
   ```
2. Parse YAML metadata (`pr`, `file`, `severity`) and `<finding_data>` / diff context; confirm scope with the user if multiple issues exist (or target `#<number>` directly if specified).

### Phase 2: Minimal Local Fix + Self-Healing Loop

For each issue:

1. Create a branch: `git checkout -b fix/ai-review-issue-<number>`.
2. Read the target file with `read_file` and check `second-brain` for similar past bugs.
3. Apply a surgical fix using `edit_file` (never rewrite unrelated code).
4. Write/update a regression test and run manifest checks (max 3 retry loops):
   ```bash
   node scripts/awf/exec.mjs lint --root .
   node scripts/awf/exec.mjs typecheck --root .
   node scripts/awf/exec.mjs test --root .
   ```
5. Commit with `Fixes #<number>`, push branch, and open PR via `gh pr create --label "ai-auto-fix"`.
6. Persist root cause and fix to `second-brain` (`remember` + `link`).
7. Optional AFK notification via `teleport-bridge` if `../teleport/` exists.
