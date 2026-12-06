---
name: debug
description: >-
  Systematic 4-phase root-cause debugging with Scout & Diagnose artifact gates,
  GitNexus impact analysis, MRE isolation, regression tests, and /boost
  escalation for hard concurrency bugs.
---

# /debug — Systematic Root-Cause Debugging

## Steps

### Phase 1: Reproduce + Recall

1. Capture the exact symptom, error output, and environment.
2. Recall past similar bugs via `second-brain` MCP (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "{symptom}"`).
3. Report relevant past incidents if found.

### Phase 1A: Scout (Mandatory Before Proposing Any Fix)

1. Read `.planning/STATE.md`, `.agents/rules/rationalization-prevention.md`, and relevant active phase (`python .agents/scripts/plan_hydrate.py context {slug}` if applicable).
2. Inspect likely files/modules without editing yet.
3. Check recent git history: `git log -20 -- <suspected-path>` (or `git log -20 --oneline`).
4. When `gitnexus` MCP is available, run `context({name: "<symbol>"})` and `impact({target: "<symbol>", direction: "upstream"})` before editing any symbol.
5. Write/update `.agents/artifacts/<run-id>/context-snippets.json`.

### Phase 1B: Diagnose (Mandatory Gate)

1. Reproduce the issue deterministically, or record exactly why reproduction is blocked.
2. Separate **Symptom**, **Suspected cause**, **Confirmed cause**, and **Unknowns**.
3. Write/update `.agents/artifacts/<run-id>/risk-gate.json`. Stop for explicit approval if `decision: "BLOCK"` or HIGH/CRITICAL blast radius.
4. Record pre-fix rationalization checks in `.agents/artifacts/<run-id>/adversarial-validation.json`.

### Phase 2: Isolate (MRE & Bisection)

1. Build a Minimal Reproducible Example (MRE) and a fast single-command check.
2. Use `git bisect` (or code bisection) for recent regressions; for silent failures, nondeterminism, `strace`, or verbose env flags (`DEBUG=*`, `RUST_LOG=trace`, `PYTHONFAULTHANDLER=1`), see [advanced-tactics.md](./references/advanced-tactics.md).
3. **Escalation for hard bugs**: For elusive race conditions, deadlocks, memory corruption, or subtle algorithmic bugs (when available on paid plans), recommend or invoke Antigravity's native `/boost` deep reasoning pipeline.

### Phase 3: Fix & Verify

1. For risky fixes, isolate in a worktree (`python .agents/scripts/worktree_runner.py run ...` or `invoke_subagent(..., Workspace="branch")`).
2. Write the failing regression test **first**, then apply the minimal root-cause fix.
3. Run `node scripts/awf/exec.mjs lint`, `node scripts/awf/exec.mjs typecheck`, and `node scripts/awf/exec.mjs test`.
4. Update `.agents/artifacts/<run-id>/{verification,review-decision,adversarial-validation}.json` and run:
   ```bash
   python .agents/scripts/checklist.py .
   ```

### Phase 4: Persist Lesson (Mandatory)

1. Save root cause, fix, and guardrail test to `second-brain` (`remember` + `link`) or `local_brain.py`.
2. Update `.planning/STATE.md`.
