<!-- awf:managed:start -->

# AWF Antigravity Adapter

- Project: **awf-enterprise-template**
- Platform: **Google Antigravity** (`.agents/`)
- Package manager: **npm**
- MUST read `.awf/policy/core.md` before non-trivial work.
- MUST consult `.agents/rules/rationalization-prevention.md` before code writing or completion claims.
- Resolve quality commands from `.awf/manifest.json` (or `node scripts/awf/exec.mjs <key>`); do not hard-code a package manager.
- Model/provider selection is client/user-owned (supports Antigravity's dual-model `Orchestrator` Planner <-> Executor loop via `exit_plan_mode` / `enter_plan_mode`).
- Optional integrations are capability-detected and must degrade gracefully.
- Use Antigravity-native tools (`invoke_subagent`, `run_workflow`, `ask_question`, `Orchestrator`, `/plan`, `/grill-me`, `/boost`, `/swarm`, `/teamwork`, `/browser`) when available; do not invent unsupported capabilities.

<!-- awf:managed:end -->

# Antigravity Notes

- Target surfaces: **Antigravity App**, **Antigravity CLI (`agy`)**, **Antigravity IDE & Extensions**, and **Antigravity Python SDK (`google-antigravity`)**.
- Recommended execution mode: **Orchestrator** (`Settings > Models > Orchestrator Settings` in App, `/model` or `agy --model "Orchestrator (...)"` in CLI) for day-to-day Planner ↔ Executor coordination via `exit_plan_mode` / `enter_plan_mode` and explicit `Re-plan if:` triggers.
- Workspace customizations live under `.agents/` (`skills/`, `agents/`, `rules/`, `hooks.json`, `mcp_config.json`, plus discovery manifests `skills.json`, `rules.json`, `agents.json`, `plugins.json`).
- Use `/plan`, `/grill-me`, `/awf-plan`, `/review-plan`, `/code`, `/debug`, `/test`, `/audit`, `/deploy`, and Antigravity's native orchestrators (`/boost`, `/swarm`, `/teamwork`, `/run-workflow`, `/browser`, `/automation`).
- Project-specific rules may be added below this section; `node scripts/awf/sync.mjs --root .` preserves everything outside the `awf:managed` markers.
