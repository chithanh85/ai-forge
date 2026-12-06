---
name: design
description: >-
  Produces technical architecture, database schema, API contracts, ADRs, and
  interactive Generative UI / Mermaid architecture diagrams before coding.
---

# /design — Technical & Database Design

## Steps

### Phase 1: Context + Recall

1. Read active plan in `docs/plans/active/` and `.planning/STATE.md`.
2. Load `database-design`, `api-patterns`, and `system-design` skills.
3. Recall past architecture decisions via `second-brain` (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "{feature} design"`).

### Phase 2: Database & API Design

1. Design schema using `database-design` defaults (UUID/ULID, timezone-aware timestamps, indexed FKs, N+1 prevention) and write migrations.
2. Inspect existing API patterns first (`src/` routes/handlers) and define consistent schemas and auth/authz boundaries.
3. For complex architecture tradeoffs, run the 5-Persona Debate from `brainstorm` (`Tech Lead`, `Security`, `UX`, `QA`, `Product Owner`).

### Phase 3: Visual Design & ADRs

1. Create an Architecture Decision Record in `docs/adr/` using `docs/templates/decision.md`.
2. Visualize flows with Mermaid diagrams or Antigravity `generative_ui` (self-contained HTML artifact using theme CSS tokens `var(--background)`, `var(--foreground)`, `var(--card)` and `<agent-embed>` for compact inline visuals `<= 450px`).
3. Persist ADR summary to `second-brain`.
4. Next: `/awf-plan` (if plan refinement needed) or `/code`.
