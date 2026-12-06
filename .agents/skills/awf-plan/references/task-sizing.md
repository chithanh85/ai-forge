# Task Sizing & Estimation Guide

Canonical AWF plans live in `docs/plans/active/{feature-slug}/` as split phase files (`index.md` + `phase-XX-{phase-name}.md` + `current-phase.txt`). Use this guide when breaking work into bounded tasks inside each phase.

## Estimation Scale (S / M / L / XL)

| Size   | Time | Characteristics                         |
| ------ | ---- | --------------------------------------- |
| **S**  | 1-2h | Single file, clear requirements         |
| **M**  | 2-4h | 2-3 files, some decisions needed        |
| **L**  | 4-8h | Multi-file, integration, tests          |
| **XL** | 8h+  | Cross-service, migration, complex logic |

> **Rule:** If a task is **XL**, split it into smaller **S/M** tasks before implementation.

## Per-Task Breakdown Fields

Each task inside `phase-XX-*.md` should define:

- **Files:** Exact files to create or modify
- **Dependencies:** Prerequisite tasks or gates
- **Estimate:** `S` / `M` / `L` (avoid unsplit `XL`)
- **Acceptance:** Measurable verification outcome
- **Tests:** Unit, integration, or regression tests required

## Plan Quality Checklist & Anti-Patterns

- [ ] Read `.planning/STATE.md`, `.planning/ROADMAP.md`, and `.planning/REQUIREMENTS.md` before planning
- [ ] Every task has acceptance criteria and test requirements
- [ ] Dependencies are ordered cleanly with explicit Out of Scope and Risks sections
- [ ] Total effort is realistic (target 5-8 bounded tasks across phases)

| ❌ Don't                          | ✅ Do                              |
| --------------------------------- | ---------------------------------- |
| Plan without reading STATE.md     | Always check current state first   |
| Tasks without acceptance criteria | Every task must be verifiable      |
| One giant XL task                 | Split into bounded S/M tasks       |
| Plan without clarifying unknowns  | Use `/grill-me` or `ask_question`  |
| Over-plan a trivial 1-file fix    | Keep tiny fixes compact            |
