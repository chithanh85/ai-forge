---
name: code
description: >-
  Executes TDD implementation with AWF contract gates, isolated workspaces,
  self-healing test loops, artifact verification, and Second Brain recall/save.
  Use when implementing an approved plan or feature.
---

# /code — Implementation (TDD + Self-Healing + Verification Gate)

## Steps

### Phase 1: Preflight + Recall

1. Read `.planning/STATE.md` and `.agents/rules/rationalization-prevention.md`.
2. List split plans: `python .agents/scripts/plan_hydrate.py list`.
3. Hydrate only the active phase: `python .agents/scripts/plan_hydrate.py context {feature-slug}`.
4. Load domain skills as needed (`clean-code`, `testing-patterns`, `database-design`).
5. Recall past patterns/lessons from `second-brain` MCP (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "{feature name}"`).

### Phase 2: Contract + Risk Gate

1. Validate that an active plan exists in `docs/plans/active/{feature-slug}/` (`index.md`, `phase-XX-*.md`, `current-phase.txt`). If absent, run `/awf-plan` (or native `/plan`) first.
2. Confirm the 5-part contract is satisfied (Expected output, Acceptance Criteria, Scope boundary, Non-negotiable constraints, Touchpoints).
3. Record pre-edit rationalization checks in `.agents/artifacts/<run-id>/adversarial-validation.json`.
4. Validate `.agents/artifacts/<run-id>/risk-gate.json` and scored `review-decision.json` (no `BLOCK`, no reviewer score `< 3`).
5. `--fast` may use compact plan/risk artifacts, but cannot skip planning, risk review, TDD, or artifact validation.

### Phase 2.5: Checkpoint & Isolated Execution

1. Initialize checkpoint state:
   ```bash
   python .agents/scripts/session_manager.py checkpoint init --run-id {run-id} --task {task-title} --agent-id {agent-id} --agent-role worker --plan-slug {plan-slug}
   ```
2. For parallel write-agents in Antigravity:
   - When using `invoke_subagent`, pass `Workspace="branch"` (isolated clone) or `Workspace="share"` (isolated working copy) so parallel writers never collide.
   - When coordinating via `/swarm`, give parallel editors `workspace:"share"` or `workspace:"branch"` and require commits before `kill`.
   - When running automated CLI commands in isolation, use `.agents/scripts/worktree_runner.py run --run-id {run-id} --task {task-title} --agent-id {agent-id} --agent-role worker --cleanup on-success -- <cmd>`.

### Phase 3: TDD Cycle (Red → Green → Refactor)

1. **RED**: Write a failing test first for the target behavior.
2. **GREEN**: Write minimal code to make the test pass.
3. **REFACTOR**: Clean up without breaking tests or duplicating logic.

### Phase 4: Self-Healing Loop & Orchestrator Hand-Back (Max 3 Retries)

- On test/lint/typecheck failure: read the actual error output, diagnose root cause, fix code (never weaken test assertions), and re-run (max 3 attempts before escalating to the user).
- **Antigravity `Orchestrator` Mode:** Fix the first failure locally; if a plan-specified verification fails twice, an assumption in the plan breaks, or any `Re-plan if:` trigger fires, call `enter_plan_mode` immediately with what failed rather than improvising a third workaround.

### Phase 5: Post-Implementation Verification & Artifact Gate

1. Run manifest-resolved quality commands:
   ```bash
   node scripts/awf/exec.mjs lint --root .
   node scripts/awf/exec.mjs typecheck --root .
   node scripts/awf/exec.mjs test --root .
   ```
2. Update `.agents/artifacts/<run-id>/verification.json`, `review-decision.json`, and `adversarial-validation.json`.
3. Run the fail-closed checklist:
   ```bash
   python .agents/scripts/checklist.py .
   ```
4. Update `.planning/STATE.md` and persist lessons to `second-brain` (`remember` + `link`).
5. When all phases of a plan are verified complete, move `docs/plans/active/{feature-slug}` to `docs/plans/completed/{feature-slug}`.

### Phase 6: Next Steps & Optional Teleport

- `/test` → Full verification & live browser E2E checks
- `/audit` → Security scan (`vbs-scan-security`)
- `/deploy` → Release & deployment checks
- If `../teleport/scripts/send-telegram.mjs` exists and user requested AFK reporting, notify via `teleport-bridge`.
