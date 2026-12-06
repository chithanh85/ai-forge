---
name: awf-plan
description: >-
  Creates an AWF v5.0 structured implementation plan with the 5-part contract,
  risk gate, split phase files, and Second Brain memory. Use when planning a
  feature after or alongside Antigravity's native /plan or /grill-me.
---

# /awf-plan — AWF Contract & Split-Phase Planning

> Complements Antigravity's built-in `/plan` (Plan Mode + `exit_plan_mode`) and `/grill-me` (Socratic interview) without colliding with the `/plan` command name.

## When to Use

- Native `/plan` gives you Plan Mode (`exit_plan_mode` / `enter_plan_mode`) and pairs with Antigravity's dual-model **Orchestrator** (`Planner <-> Executor`) loop.
- Run `/awf-plan` when the project requires AWF's durable 5-part contract, split phase files (`docs/plans/active/<slug>/`), and artifact-gated verification (`context-snippets.json`, `risk-gate.json`).
- You can combine them: use `/grill-me` to resolve ambiguities, then `/awf-plan` to persist the split plan and gates.

## Steps

### Phase 1: Context + Recall

1. Read `.planning/REQUIREMENTS.md` and `.planning/STATE.md`.
2. Read `.agents/rules/rationalization-prevention.md`.
3. Auto-recall past related work:
   - If `second-brain` MCP is available: `recall(query="{feature} planning implementation")`.
   - Local fallback: `python .agents/skills/auto-memory/scripts/local_brain.py recall "{feature}"`.
4. Report similar past implementations, lessons, and effort calibration.

### Phase 2: 5-Part Contract Gate (Required, Including `--fast`)

Before task breakdown, define and validate the 5-part plan contract:

| Prerequisite               | Required Content                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| Expected output            | Concrete files, behavior, docs, or artifacts to produce.                                     |
| Acceptance Criteria        | Given-When-Then bullets with measurable pass/fail outcomes.                                  |
| Scope boundary             | Files/areas allowed and explicitly forbidden.                                                |
| Non-negotiable constraints | Security, TDD, style, migration, compatibility, and no-credential rules.                     |
| Touchpoints                | Callers, dependents, routes, scripts, docs, external services, and GitNexus impact findings. |

Rules:

1. If any prerequisite is missing, clarify via `ask_question` or record an explicit assumption before planning.
2. `--fast` may use a compact contract table, but it cannot skip the contract, risk gate, rationalization check, or checklist.
3. Run the rationalization-prevention check from `.agents/rules/rationalization-prevention.md`.
4. Create or update `.agents/artifacts/<run-id>/context-snippets.json` and `.agents/artifacts/<run-id>/risk-gate.json`.
5. If `risk-gate.json` has `decision: "BLOCK"`, stop before task breakdown.

### Phase 3: Split-Phase Plan Creation

1. Break feature into bounded tasks (5–8 tasks per plan) with dependencies, complexity (`S`/`M`/`L`/`XL`), acceptance criteria, and test requirements (see [task-sizing.md](./references/task-sizing.md); split `XL` tasks into `S`/`M`).
2. Create `docs/plans/active/{feature-slug}/index.md` containing the 5-part contract.
3. Create phase files: `docs/plans/active/{feature-slug}/phase-XX-{phase-name}.md`.
4. Write the active phase filename to `docs/plans/active/{feature-slug}/current-phase.txt`.
5. Verify hydration:
   ```bash
   python .agents/scripts/plan_hydrate.py context {feature-slug}
   ```
6. Under Antigravity **Orchestrator** / Plan Mode, include manifest-resolved verification commands and explicit **`Re-plan if:`** hand-back triggers when calling `exit_plan_mode`, then run `/review-plan {feature-slug}` before `/code` so scored reviews are persisted to `review-decision.json`.

### Phase 4: Tracking & Memory

1. Update `.planning/ROADMAP.md`, `.planning/MILESTONES.md`, and `.planning/STATE.md`.
2. Persist plan summary via `second-brain` (`remember` + `link`) or `local_brain.py`.

### Phase 5: Next Steps

- `/review-plan {feature-slug}` — Parallel architecture & experience review gate
- `/design` — Technical & database design (when risk or schema changes require it)
- `/code` — Start TDD implementation
