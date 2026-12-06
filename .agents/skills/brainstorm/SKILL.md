---
name: brainstorm
description: >-
  Structured brainstorming, Socratic Gate, options analysis, and 5-Persona
  Debate before building complex features or architecture changes. Pairs with
  Antigravity's native /grill-me for deep interactive interviews.
---

# /brainstorm — Think Before You Build

> **The most expensive code is code that solves the wrong problem.**
> Tip: Combine with Antigravity's built-in `/grill-me` when you want a one-question-at-a-time interactive alignment interview.

## Steps

### Phase 1: Context + Recall

1. Read `.planning/STATE.md`, `.planning/REQUIREMENTS.md`, and `docs/ARCHITECTURE.md`.
2. Recall past decisions and rejected approaches via `second-brain` (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "{topic}"`).

### Phase 2: Socratic Gate (Mandatory Before Coding)

Ask clarifying questions using `ask_question` (for structured choices) or concise text covering:

1. **Goal**: What problem does this solve?
2. **Users**: Who uses it and how?
3. **Scope**: Minimum viable version vs out-of-scope?
4. **Constraints**: Timeline, compatibility, security, or stack locks?
5. **Success**: Objective pass/fail criteria?

Wait for answers and summarize understanding before proposing designs. Read [references/dynamic-questioning.md](./references/dynamic-questioning.md) when scoping domain-specific questions.

### Phase 3: Options Analysis & 5-Persona Debate

Present 2–3 options with Pros, Cons, Effort (`S`/`M`/`L`), Risk, and a clear recommendation.
For high-impact architecture, database, or API decisions, run a **5-Persona Debate** (`Tech Lead`, `Security`, `UX`, `QA`, `Product Owner`) and document highlights in `docs/plans/active/{slug}/references/architecture_debate.md` or your summary.

### Phase 4: Persist Decision & Next Steps

1. Save decision and rationale to `second-brain` (`remember` + `link`), and update `.planning/REQUIREMENTS.md` and `.planning/STATE.md`.
2. Next:
   - `/ba-pipeline` — Full-auto Use Cases → User Stories → Split Plan
   - `/awf-plan` (or native `/plan`) — Implementation plan
   - `/design` — Technical & database design
