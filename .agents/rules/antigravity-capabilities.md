---
trigger: model_decision
description: "Apply when selecting Antigravity Orchestrator mode (Planner <-> Executor) or multi-agent modes (Subagents, run_workflow, /boost, /swarm, /teamwork), or configuring Scheduled Automations (sidecar.json), Plugins, Lifecycle Hooks, Generative UI, or MCP Apps."
---

# Antigravity 2.0 Capabilities Reference

## 0. Native Orchestrator Mode (Planner <-> Executor)

- **Single-conversation dual-model loop**: Select **Orchestrator** (`Settings > Models > Orchestrator Settings` in App, or `/model` / `agy --model "Orchestrator (...)"` in CLI) for day-to-day features, bugfixes, and refactors.
- **Role split**: The Planner turn analyzes code read-only, aligns constraints, embeds verification commands and explicit **`Re-plan if:`** conditions, then hands off via `exit_plan_mode`. The Executor turn writes edits/tests and calls `enter_plan_mode` immediately (never improvising past the plan) when a verification fails twice, assumptions break, scope drifts, a `Re-plan if:` trigger fires, or a `[plan review]` checkpoint arrives.
- Note: Standalone `/effort` / `--effort` overrides do not apply to `Orchestrator`; configure planner/executor effort inside Orchestrator Settings or `/model`. Pair single-conversation `Orchestrator` with the multi-agent tiers below whenever independent subtasks benefit from parallel execution.

## 1. Multi-Agent Selection

- **Background Subagents (`invoke_subagent`)**: 2–5 independent tasks. Use `Workspace: "inherit"` for readers/reviewers and `"branch"` or `"share"` for parallel writers. Resume via `send_message`; never poll.
- **Dynamic Workflows (`run_workflow`)**: Use Python scripts (`phase`, `agent`, `parallel`, `pipeline`, `call_tool`, `trajectory`) when orchestration is programmatic fan-out/fan-in with JSON-schema `finish` outputs.
- **Boost (`/boost`)**: Iterative deep reasoning (`Orchestrator` → initial/improvement workers) for subtle bugs, race conditions, and algorithms (paid plans).
- **Swarm (`/swarm`)**: Named workers + `@verifier` collaborating on a shared message board with channels (`#area`) and `@mentions`.
- **Teamwork (`/teamwork`)**: Multi-milestone projects with upfront scoping interview and `Critic`, `Challenger`, `Auditor`, and `Success Auditor` gates (paid plans).

## 2. Scheduled Automations (`sidecar.json`)

- Create recurring background automations in `~/.gemini/config/sidecars/<id>/sidecar.json` with `"builtin": "schedule"`, `"args": ["CRON_TZ=<IANA> <cron>", "--reuse-conversation", "agentapi", "new-conversation", "--", "<prompt>"]` (omit `--reuse-conversation` for fresh conversations per run), `"restart_policy": "always"`, and scoped `"agent_permissions.access_grants"`.
- See `.agents/examples/daily-pr-triage.sidecar.json` as a template. Never auto-enable `user_config.json` from agent tools; link the user to `[Open Automations Dashboard](sidecar://dashboard)`.

## 3. Lifecycle Hooks (`.agents/hooks.json`)

- Supported events: `SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`, `Stop`.
- Payloads arrive on `stdin` as **camelCase** JSON (`conversationId`, `workspacePaths`, `cwd`, `toolCall`, `continuationActive`).
- `Stop` hooks **must** check `continuationActive === true` before requesting `"decision": "continue"` to avoid infinite loops.

## 4. Generative UI & MCP Apps

- **Generative UI**: Save standalone `.html` artifacts with `UserFacing: true`, use CSS variables (`--background`, `--foreground`, `--card`, `--card-border`), and use `<agent-embed>` only for compact inline widgets (`<= 450px` tall).
- **MCP Apps (SEP-1865)**: Expose `ui://` HTML resources (`text/html;profile=mcp-app`) via `_meta.ui.resourceUri` and `@modelcontextprotocol/ext-apps`; persist state eagerly via `app.callServerTool()` with `visibility: ["app"]`.

## 5. Surfaces & Ecosystem

- **App / IDE / CLI (`agy`) / SDK (`google-antigravity`)**: Share `.agents/` workspace customizations and `~/.gemini/config/` personal customizations.
- **Plugins**: Bundle `plugin.json`, `skills/`, `agents/`, `rules/AGENTS.md`, `hooks.json`, and `mcp_config.json` under `plugins/<name>/`.
