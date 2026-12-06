---
name: optimize
description: >-
  Runs an autonomous quantitative code, prompt, or performance optimization
  loop using Git ratchet (init -> propose -> evaluate -> commit/revert ->
  finish). Use when optimizing latency, bundle size, memory, or metrics.
---

# /optimize — Quantitative Git Ratchet Optimization

> Automates iterative optimization using `scripts/maintenance/optimize.mjs` so improvements commit on an isolated branch and regressions or test failures revert automatically.

## Steps

### Phase 1: Preflight & Scope

Define:

- **Target file** (`--target`)
- **Benchmark command** (`--run-cmd`)
- **Metric regex** (`--metric-pattern`, e.g. `Duration: (\d+)ms`)
- **Direction** (`--direction lower|higher`)
- **Safety test command** (`--test-cmd`, e.g. `node scripts/awf/exec.mjs test --root .`)

### Phase 2: Initialize Isolation Branch

Ensure `git status` is clean, then initialize state at `.agents/optimize-state.json`:

```bash
node scripts/maintenance/optimize.mjs init \
  --target <file_path> \
  --run-cmd "<benchmark_command>" \
  --metric-pattern "<regex_pattern>" \
  --direction <lower|higher> \
  --test-cmd "<test_command>"
```

### Phase 3: Experiment Loop (Max 5–10 Iterations)

1. Form a concise hypothesis and edit only the target scope.
2. Evaluate:
   ```bash
   node scripts/maintenance/optimize.mjs evaluate
   ```
3. If `accepted`: keep the new baseline and iterate. If `rejected`: `optimize.mjs` has already reverted changes — try a different hypothesis.

### Phase 4: Merge, Clean Up & Remember

1. Merge improvements back and delete the temporary branch:
   ```bash
   node scripts/maintenance/optimize.mjs finish
   ```
2. Persist baseline → best metric and winning technique to `second-brain` or `local_brain.py`, and update `.planning/STATE.md`.
