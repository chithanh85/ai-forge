---
name: parallel-agents
description: >-
  Orchestrates multi-agent work on Google Antigravity across 4 native tiers:
  background subagents (invoke_subagent), Python Dynamic Workflows
  (run_workflow), /boost deep reasoning, and /swarm or /teamwork. Use when a
  task has independent workstreams or benefits from parallel review.
---

# Parallel Agents — Antigravity Native 4-Tier Orchestration

## Decision Matrix: Choose the Right Antigravity Mode

| Mode                                                     | When to Use                                                                                                                                                                    | Isolation                                                           | Plan Tier                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | -------------------------------------------- |
| **Native `Orchestrator`** (Model Selector)               | Day-to-day feature, bugfix, or refactor where a Planner model designs/reviews (`exit_plan_mode`/`enter_plan_mode`) and a faster Executor model edits/tests in one conversation | Single-conversation loop (no concurrent file edits)                 | Google AI Pro, Ultra & Enterprise            |
| **Background Subagents** (`invoke_subagent`)             | 2–5 focused independent tasks (research, UI check, review, isolated module edit)                                                                                               | `inherit`, `branch`, or `share`                                     | All plans                                    |
| **Dynamic Workflows** (`run_workflow` / `/run-workflow`) | Programmatic fan-out/fan-in over N files/chunks, staged pipelines, structured JSON schema aggregation                                                                          | Per-agent `inherit`, `branch`, or `share`                           | All plans                                    |
| **Boost** (`/boost`)                                     | Hard single-domain problems (race conditions, deadlocks, algorithms) needing iterative challenge/fix/verify                                                                    | Isolated subagent contexts                                          | Paid plans                                   |
| **Swarm** (`/swarm`) & **Teamwork** (`/teamwork`)        | Broad parallel board coordination with `@verifier` (`/swarm`), or multi-milestone migrations/research with `Critic`/`Challenger`/`Auditor` gates (`/teamwork`)                 | `share`/`branch` (`/swarm`) or `~/teamwork_projects/` (`/teamwork`) | `/swarm`: All plans; `/teamwork`: Paid plans |

## Tier 1: Background Subagents (`invoke_subagent`)

- Spawn concurrent subagents in a single tool-call block; never poll in a loop (Antigravity delivers reactive wakeups automatically).
- Continue an existing subagent with `send_message(Recipient=conversationId, ...)` instead of spawning duplicates.
- **Workspace isolation**:
  - Read-only / review / research subagents: `Workspace: "inherit"`.
  - Parallel file-editing subagents: `Workspace: "branch"` (isolated clone) or `Workspace: "share"` (isolated working copy), or assign strictly disjoint file ownership.
- **Built-in subagents**: `research` (read-only discovery), `browser` (Chrome DevTools / built-in browser UI & E2E), `self` (clone of current agent), `image-generator`.
- **Custom subagents**: Defined in `.agents/agents/<name>.md` (e.g., `architecture-reviewer`, `experience-reviewer`, `security-auditor`, `backend-specialist`, `frontend-specialist`, `test-engineer`).

## Tier 2: Dynamic Workflows (`run_workflow`)

Write a Python workflow script using Antigravity's native primitives:

- `phase(name)` — groups UI cards and `log()` output
- `agent(prompt, schema, role, type_name, workspace, model)` — enforces structured JSON output via `finish`
- `parallel(items, fn)` / `pipeline(items, fn)` — concurrent or sequential execution
- `call_tool(name, **args)` & `await trajectory(...)` — direct tool calls and prior step mining

See ready-to-use workflows in `.agents/skills/review-plan/workflows/parallel_review.py` and `.agents/skills/audit/workflows/security_fanout.py`.

## Tier 3 & 4: Native Orchestrators (`/boost`, `/swarm`, `/teamwork`)

- **`/boost <task>`**: Suggest for subtle bugs, race conditions, or performance optimization where initial attempts should be challenged across rounds.
- **`/swarm <task>`**: Best when work splits into named workers (`@parser`, `@ui`, `@verifier`) coordinating on a shared board without coordinator bottleneck.
- **`/teamwork <goal>`**: Best for multi-day migrations, system simulations, or deep research requiring upfront scoping interviews and `Critic`/`Challenger`/`Auditor`/`Success Auditor` gates.

## Safety & Boundary Rules

1. **Disjoint ownership**: Two concurrent writers must never edit the same file in the same workspace; use `Workspace="branch"`/`"share"` or `.agents/scripts/worktree_runner.py`.
2. **Keep parent context clean**: Pass explicit file paths, constraints, and expected output format to each subagent.
3. **Verify before DONE**: Parent agent must run `node scripts/awf/exec.mjs test --root .` and `python .agents/scripts/checklist.py .` after integrating parallel outputs.
4. **Domain ownership**: Respect specialist boundaries (`frontend-specialist`, `backend-specialist`, `database-architect`, `test-engineer`, `security-auditor`, `devops-engineer`).
