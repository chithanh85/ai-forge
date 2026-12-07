# AWF Core Policy (v5.0 — Antigravity-Native)

This file is the canonical operating policy for Google Antigravity agents working in an AWF-managed repository (`App`, `agy` CLI, IDE / extensions, and `google-antigravity` Python SDK). `GEMINI.md` and `.agents/rules/*.md` adapt and enforce this policy; when they conflict with this file, this file wins unless a project-local user rule explicitly overrides it.

## 1. Preflight

- Read `.planning/STATE.md` and `.planning/PROJECT.md` when present.
- Read `docs/wiki-index.md` when present and consult relevant project knowledge before implementation.
- For non-trivial work, recall durable context via `second-brain` MCP when available; otherwise use `.agents/skills/auto-memory/scripts/local_brain.py`.
- Inspect Git branch, `HEAD`, and working tree before modifying code. Never overwrite unrelated user changes.
- Prefer repository evidence over chat assumptions.

## 2. Work intake and risk lane

Classify work before implementation using `docs/FEATURE_INTAKE.md`:

- **Tiny**: low blast radius; compact contract is acceptable.
- **Normal**: explicit plan (`/plan` or `/awf-plan`) then TDD implementation.
- **High-Risk**: `/awf-plan` (or `/plan` + `/grill-me`), `/design`, `/review-plan`, implementation, `/audit`, and explicit approval when required by `risk-gate.json`.

For non-trivial work define expected output, acceptance criteria, scope boundary, non-negotiable constraints, and touchpoints before implementation.

## 3. Simplicity and bounded change

Use the first viable rung:

1. Does this need to exist?
2. Does the codebase already solve it?
3. Can the standard library solve it?
4. Can a native platform/Antigravity feature solve it?
5. Can an already-installed dependency solve it?
6. Can the solution be materially simpler?
7. Only then add new code or dependencies.

Touch only what the task requires. Preserve established project style unless the task explicitly changes it.

## 4. Verification-driven execution

- Treat every implementation claim as a hypothesis until verified.
- Bug fixes require a regression test whenever practical.
- Prefer Red → Green → Refactor for behavioral changes.
- Do not report DONE based only on subagent claims; verify artifacts, tests, Git state, and expected behavior directly.
- A placeholder command such as `echo "Configure build"` is `NOT_CONFIGURED`, not proof of a successful production build.

Logical quality commands live in `.awf/manifest.json` under `toolchain.commands`. Use `node scripts/awf/exec.mjs <key>` or the manifest command rather than hard-coding `npm`, `pnpm`, `yarn`, or `bun`.

## 5. Contract and artifact gate

For non-trivial `/awf-plan`, `/code`, and `/debug` runs, maintain `.agents/artifacts/<run-id>/` containing:

- `context-snippets.json`
- `risk-gate.json`
- `verification.json`
- `review-decision.json`
- `adversarial-validation.json`

Completion is blocked by missing/invalid evidence, blocking risk/review decisions, failed verification commands, or failed adversarial validation. Runtime artifacts belong to the current project/session; template development history must not be treated as project history.

## 6. Rationalization prevention

Before writing code or claiming completion, consult `.agents/rules/rationalization-prevention.md`. Never waive tests, security checks, or evidence merely because a change appears small, urgent, or obvious.

## 7. Security

- Never commit secrets, tokens, real `.env` files, private keys, or credentials.
- Pin executable MCP and integration packages in `.agents/mcp_config.json`; avoid runtime `@latest` in managed configuration.
- Do not bypass Antigravity's native sandbox, permission grants, or approval policies (`--dangerously-skip-permissions` is never a workflow default).
- Never bypass CAPTCHAs or anti-bot gates.
- Apply security review (`/audit` via `vbs-scan-security` and `.agents/skills/audit/scripts/security_scan.py`) before deploy or high-risk merges.

## 8. Database defaults

When a task introduces or changes persistent relational data, default to UUID/ULID identifiers, timezone-aware timestamps, indexed foreign keys, and N+1 prevention unless the project architecture explicitly requires otherwise.

## 9. Optional capabilities and integrations

AWF core must work when optional integrations are absent. Detect capabilities instead of assuming them:

- `gitnexus` MCP (impact analysis & call graph), `second-brain` MCP (durable memory), `agy-fast` plugin (`agy-fast_fast` batched search/outline/edit/check accelerator), `chrome-devtools-mcp` / `playwright` MCP, and `google-antigravity` SDK.
- Never assume a repository index name, sibling-directory layout, provider, or model identifier from template history.

## 10. Antigravity native orchestration & model ownership

- **Model/provider selection is user/client-owned**: AWF specifies semantic capabilities (`inherit`, `pro`, `flash`, `flash_lite` tiers or roles) and never hard-codes vendor model IDs in shared workflows.
- **Native Plan Mode & `Orchestrator` Mode (Planner ↔ Executor Loop)**:
  - Antigravity's built-in **Orchestrator** mode pairs a read-only **Planner** model with a faster **Executor** model inside one continuous conversation (`exit_plan_mode` / `enter_plan_mode` + periodic `[plan review]` checkpoints).
  - Under `Orchestrator`, the Planner turn performs read-only preflight, locks in the 5-part contract + risk lane, specifies manifest-resolved verification commands (`node scripts/awf/exec.mjs <key>`, `checklist.py`), and includes explicit **`Re-plan if:`** triggers; the Executor turn implements via TDD and immediately hands control back via `enter_plan_mode` (never improvising) if a step fails twice or hits a `Re-plan if:` trigger.
  - Pair `/plan` and `/grill-me` with `/awf-plan` when durable split plans (`docs/plans/active/<slug>/`) and artifacts are required.
- **4-Tier Multi-Agent Routing**:
  - Background Subagents (`invoke_subagent`, `send_message`, `Workspace: "inherit" | "branch" | "share"`).
  - Dynamic Workflows (`run_workflow` / `/run-workflow` Python orchestration).
  - Deep Reasoning (`/boost`) for hard bugs, race conditions, and algorithms.
  - Multi-Agent Coordination (`/swarm` board with `@verifier`, or `/teamwork` for multi-milestone projects).
- **Customizations**: Use `.agents/skills/<name>/SKILL.md` (not deprecated `workflows/*.md`), `.agents/agents/<name>.md` (with verified Antigravity tool names only), `.agents/rules/*.md` (with valid `trigger` frontmatter), `.agents/hooks.json`, and `.agents/mcp_config.json`.

## 11. File hygiene and runtime state

- Project docs belong in `docs/`; scripts belong in `scripts/` or `.agents/scripts/`.
- Temporary work and worktrees belong under `.tmp/`.
- `.agents/checkpoints/` and `.agents/artifacts/*` (except `README.md`) are runtime state ignored by Git unless a project explicitly tracks run artifacts.
- Preserve user-authored content outside AWF managed regions in `GEMINI.md`.

## 12. Context and handoff

As context becomes constrained, stop broad exploration, save an evidence-backed checkpoint (`.agents/scripts/session_manager.py`) or use `/compact`, and narrow work to verified next actions.

At handoff report:

- WHAT changed
- WHY it changed
- EVIDENCE produced
- VERIFICATION run and result
- GIT state
- NEXT action or remaining risk

Persist durable lessons after meaningful bug fixes or architecture decisions when `second-brain` is available.
