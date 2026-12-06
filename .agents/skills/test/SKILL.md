---
name: test
description: >-
  Runs and expands unit, integration, and browser E2E tests via manifest
  commands, test-engineer subagents, and Antigravity's native browser subagent.
---

# /test — Testing & Verification

## Steps

### Phase 1: Analysis + Recall

1. Identify changed or untested code paths.
2. Load `testing-patterns` and `tdd-workflow` skills (and `webapp-testing` for UI/E2E).
3. Recall past flaky test patterns from `second-brain` or `local_brain.py`.

### Phase 2: Test Authoring

1. Delegate parallel test writing to `test-engineer` / `qa-automation-engineer` subagents when independent layers exist (unit, integration, E2E).
2. Follow Arrange-Act-Assert (AAA) and never relax existing test expectations to force a pass.
3. For live web UI verification, delegate to Antigravity's built-in `browser` subagent (`invoke_subagent(TypeName="browser", ...)` or `/browser`) to verify rendering, console errors, network requests, and capture screenshots.

### Phase 3: Execution & Self-Healing

1. Run the manifest test suite:
   ```bash
   node scripts/awf/exec.mjs test --root .
   ```
2. Run coverage if configured in `.awf/manifest.json` / `package.json`; otherwise report `NOT_CONFIGURED`.
3. On failure, fix production code or broken test setup (max 3 retries) without weakening assertions.

### Phase 4: Memory & Next Steps

1. Persist notable test/flaky fixes to `second-brain` or `local_brain.py`.
2. Next: `/audit` (security scan) → `/deploy`.
