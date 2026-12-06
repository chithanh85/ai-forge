---
name: ba-pipeline
description: >-
  Runs the end-to-end BA pipeline (Brainstorm -> Use Cases -> User Stories +
  Gherkin ACs -> Split Implementation Plan) with parallel subagent generation.
---

# /ba-pipeline — Full-Auto BA Pipeline

> Interactive requirements gathering upfront (`ask_question`), followed by parallel automated generation of Use Cases, User Stories, and an AWF split plan.

## Shortcut Variants

- `/ba-pipeline`: Full pipeline (Phase 1 → 5)
- `/ba-pipeline --from-requirements`: Skip Phase 1 and read existing `.planning/REQUIREMENTS.md`
- `/ba-pipeline --uc-only`: Generate Use Cases only (Phase 2)
- `/ba-pipeline --us-only`: Generate User Stories only (Phase 3)

## Steps

### Phase 1: Brainstorm & Confirm Requirements (Interactive)

1. Read `.planning/STATE.md` and `.planning/REQUIREMENTS.md`; recall prior domain context from `second-brain` or `local_brain.py`.
2. Use `ask_question` (or plain-text Socratic questions) to clarify Problem, Actors, Core Flow, Edge Cases, and System Boundaries.
3. Summarize requirements and confirm with the user before automating Phases 2–4.
4. Save confirmed scope to `.planning/REQUIREMENTS.md`.

### Phase 2: Use Case Generation (Parallel)

1. Load `.agents/skills/use-case-writer/SKILL.md` (override: skip per-UC interactive confirmations).
2. Identify UC candidates (goal-driven, event-driven, CRUD-driven).
3. If `>= 2` UCs: spawn up to 4 concurrent `invoke_subagent` workers (or `run_workflow` `parallel`), each writing one `docs/use-cases/{UC-ID}_{uc-name-kebab}.md`.

### Phase 3: User Stories + Acceptance Criteria (Parallel)

1. Load `.agents/skills/ba-zone-user-story-ac-writer/SKILL.md` (override: auto-apply INVEST + Gherkin Given-When-Then).
2. If `>= 2` UCs: fan out across concurrent `invoke_subagent` workers, saving `docs/user-stories/{US-ID}_{story-name-kebab}.md` with unique sequential IDs.

### Phase 4: Split Implementation Plan

1. Load `plan-writing` and `.agents/rules/rationalization-prevention.md`.
2. Group User Stories into logical phases and write:
   - `docs/plans/active/{feature-slug}/index.md` (with 5-part AWF contract)
   - `docs/plans/active/{feature-slug}/phase-XX-{phase-name}.md`
   - `docs/plans/active/{feature-slug}/current-phase.txt`
3. Verify hydration: `python .agents/scripts/plan_hydrate.py context {feature-slug}`.
4. Update `.planning/STATE.md` and `.planning/ROADMAP.md`.

### Phase 5: Summary, Memory & Next Steps

1. Persist summary to `second-brain` or `local_brain.py`.
2. Next: `/review-plan {feature-slug}` → `/design` → `/code`.
