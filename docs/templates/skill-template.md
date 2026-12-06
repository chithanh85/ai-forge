# Skill Template Pattern (AWF v5.0 / Google Antigravity)

> Every workspace skill lives one level deep at `.agents/skills/<skill-name>/SKILL.md`, with `name` matching its directory, `description <= 1024` characters, and body `<= 24,000` bytes. Do NOT create nested `SKILL.md` files deeper than one level or hard-code concrete numbered vendor model IDs.

## Directory Layout

```text
.agents/skills/<skill-name>/
├── SKILL.md            # Entry point discovered by Antigravity
├── references/         # Optional deep guides loaded on demand
├── scripts/            # Optional helper/audit scripts
└── workflows/          # Optional Python run_workflow scripts (e.g. fan-out)
```

## Required Sections in `SKILL.md`

```markdown
---
name: skill-name
description: "Third-person trigger condition explaining when Antigravity should invoke this skill (<= 1024 chars)."
---

# {Skill Name} — {Action Verb}

> One-line operating philosophy

## When This Skill Activates

| Trigger | Example |
| ------- | ------- |

## Context Loading

Read `.planning/PROJECT.md`, `.awf/manifest.json`, and the relevant target modules before proposing edits or architecture advice.

## Workflow / Decision Framework

(Project-aware questions and deterministic steps, not generic textbook dumps)

## Cross-References

(Related `.agents/skills/*`, `.agents/agents/*`, or native Antigravity commands `/plan`, `/boost`, `invoke_subagent`, `run_workflow`)

## Verification

(Logical command via `node scripts/awf/exec.mjs <key> --root .`, script check, or `.agents/scripts/checklist.py .`)

## Anti-Patterns

(Concrete project mistakes to avoid)
```

## Key Principles

1. **Inspect YOUR codebase first:** Check `.awf/manifest.json`, actual configs, and existing callers before recommending changes.
2. **Progressive disclosure:** Keep `SKILL.md` concise (`<= 24 KB`); offload large checklists, schemas, and examples to `references/`.
3. **Always verify cleanly:** Every operational skill specifies an observable command or check (`doctor.mjs`, `checklist.py`, or tests).
4. **No static filler:** Avoid generic tutorials; anchor every rule to concrete project files and commands.
