# Google Antigravity Native Reference Guide (AWF v5.0)

AWF v5.0 targets **Google Antigravity** natively across all four platform surfaces: **Antigravity App**, **Antigravity CLI (`agy`)**, **Antigravity IDE & Extensions**, and **Antigravity Python SDK (`google-antigravity`)**.

---

## 1. Workspace Discovery & Budget Contract

Antigravity scans `GEMINI.md` and `.agents/` walking upward from the working directory to the repository root:

| Surface             | Path                                         | Requirements Validated by `doctor.mjs` & Tests                                                                                                 |
| ------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Root Rule           | `GEMINI.md`                                  | Plain Markdown (`always_on`), **no UTF-8 BOM, no YAML frontmatter**, `<= 24,000` bytes                                                         |
| Modular Rules       | `.agents/rules/*.md`                         | YAML `trigger` (`always_on`, `model_decision` + `description`, `glob` + `globs`, `manual`), `<= 24 KB`                                         |
| Agent Skills        | `.agents/skills/<name>/SKILL.md`             | 1-level directory scan, matching `name`, `description <= 1024` chars, body `<= 24,000` bytes                                                   |
| Custom Subagents    | `.agents/agents/<name>.md`                   | Antigravity tools only (`read_file`, `edit_file`, `write_file`, `run_command`, `manage_task`, `search_web`, `send_message`)                    |
| Lifecycle Hooks     | `.agents/hooks.json`                         | Valid events (`SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`, `Stop`); `./` paths exist relative to `.agents/` |
| MCP Config          | `.agents/mcp_config.json`                    | Stdio or Streamable HTTP (`url` / `serverUrl`), pinned package versions (reconciled by `configure.mjs`)                                        |
| Discovery Manifests | `.agents/{skills,rules,agents,plugins}.json` | Default `{"entries": []}`; declare `entries` / `inherits` / `include_only` / `exclude` for shared external paths                               |

Sync `GEMINI.md` after updating `.awf/manifest.json`:

```bash
node scripts/awf/sync.mjs --root .
```

---

## 2. Skills Architecture (49 Skills) & Dynamic Workflows

Deprecated `.agent/workflows/*.md` files are retired. Repeatable workflows and domain guidance live together as 1-level **Agent Skills** under `.agents/skills/<name>/SKILL.md`, with heavy references or Python orchestrators placed in subfolders (`references/`, `scripts/`, `workflows/`).

### 14 Workflow Slash-Command Skills

| Skill             | Role & Key Integration                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/brainstorm`     | Socratic exploration, options trade-offs, 5-persona review (pairs with `/grill-me`)                                                              |
| `/ba-pipeline`    | Brainstorm -> Use Cases -> INVEST User Stories + Gherkin ACs -> Split Plan                                                                       |
| `/awf-plan`       | 5-part AWF contract, `risk-gate.json`, split `docs/plans/active/<slug>/` (pairs with `/plan`)                                                    |
| `/review-plan`    | Dual independent plan review via `run_workflow` ([parallel_review.py](../../.agents/skills/review-plan/workflows/parallel_review.py))            |
| `/design`         | Data models, API contracts, ADRs, Mermaid & `generative_ui` interactive diagrams                                                                 |
| `/code`           | TDD Red-Green-Refactor, worktree isolation, Self-Healing loop, 5-Artifact Gate                                                                   |
| `/debug`          | 4-phase MRE isolation & regression proof (`/boost` escalation for hard concurrency bugs)                                                         |
| `/test`           | Manifest test commands + `browser` subagent live UI verification                                                                                 |
| `/audit`          | Security scan (`vbs-scan-security`) + fan-out via `run_workflow` ([security_fanout.py](../../.agents/skills/audit/workflows/security_fanout.py)) |
| `/optimize`       | Quantitative Git ratchet optimization (`scripts/maintenance/optimize.mjs`)                                                                       |
| `/deploy`         | Pre-deploy lint/typecheck/test/security/env parity + real build + post-deploy smoke checks                                                       |
| `/fix-issues`     | Fetch open `auto-fixable` issues, apply verified local minimal fix + test, open PR                                                               |
| `/setup-services` | Bootstrap GitHub CI secrets, self-hosted runner, and Cloudflare Second Brain                                                                     |
| `/setup-teleport` | Set up optional `../teleport/` Telegram AFK reporting bridge                                                                                     |

### 35 Domain & Engineering Skills

- **Product & BA:** `ba-zone-user-story-ac-writer`, `use-case-writer`, `plan-writing`, `behavioral-modes`, `documentation-templates`
- **Multi-Agent, Memory & Knowledge:** `parallel-agents`, `auto-memory`, `obsidian-knowledge`
- **Architecture, Backend & Data:** `system-design`, `api-patterns`, `database-design`, `mcp-builder`
- **Code Craft & Languages:** `clean-code`, `nodejs-best-practices`, `python-patterns`, `rust-pro`, `i18n-localization`, `game-development`
- **Quality, Debug & Performance:** `tdd-workflow`, `testing-patterns`, `webapp-testing`, `code-review-checklist`, `advanced-debugging-tactics`, `performance-profiling`
- **Security:** `vbs-scan-security`, `vulnerability-scanner`, `red-team-tactics`
- **Operations, OS & Growth:** `deployment-procedures`, `server-management`, `powershell-windows`, `bash-linux`, `browser-ops`, `teleport-bridge`, `seo-fundamentals`, `geo-fundamentals`

---

## 3. Custom Subagents Roster (22 Subagents)

| Category                           | Count | Subagents                                                                                                                      | Write Tools Enabled |
| ---------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| **Read-Only Scouts & Reviewers**   | 6     | `explorer-agent`, `project-planner`, `product-manager`, `product-owner`, `architecture-reviewer`, `experience-reviewer`        | No                  |
| **Coordination & Core Eng**        | 6     | `orchestrator`, `backend-specialist`, `frontend-specialist`, `database-architect`, `mobile-developer`, `game-developer`        | Yes (`sandbox`)     |
| **QA, Debug & Refactor**           | 4     | `test-engineer`, `qa-automation-engineer`, `debugger`, `code-archaeologist`                                                    | Yes (`sandbox`)     |
| **Perf, Security, Infra & Growth** | 6     | `performance-optimizer`, `security-auditor`, `penetration-tester`, `devops-engineer`, `documentation-writer`, `seo-specialist` | Yes (`sandbox`)     |

> Note: `.agents/agents/orchestrator.md` defines the workspace **multi-domain coordinator subagent** (`subagent: true`, `mainAgent: false`, `commandExecutionPolicy: sandbox`). It complements Antigravity's built-in **Orchestrator** model mode by decomposing cross-domain work across the other 21 specialists and running the parent synthesis gate.

---

## 4. Native `Orchestrator` Mode & 4-Tier Multi-Agent Execution

0. **Native `Orchestrator` Mode (`Planner <-> Executor`):** Select **Orchestrator** in the model selector (**Settings > Models > Orchestrator Settings** in App; `/model` or `agy --model "Orchestrator (...)"` / `--model gemini-pro-orchestrator` on Enterprise in CLI). A stronger Planner model conducts read-only planning with explicit `Re-plan if:` conditions (`exit_plan_mode`), while a faster Executor model implements and verifies, automatically handing back via `enter_plan_mode` on two consecutive failures or `[plan review]` cadence. (Standalone `/effort` and `--effort` flags do not apply to `Orchestrator`.)

1. **Background Subagents (`invoke_subagent` / `send_message`):** Use `Workspace: "inherit"` for read-only reviewers/scouts and `"branch"` or `"share"` for parallel writers. Reuse idle subagents via `send_message` when continuing the same workstream.
2. **Dynamic Workflows (`run_workflow`):** Write Python scripts orchestrating `phase`, `agent`, `parallel`, `pipeline`, `call_tool`, and `trajectory` with strict JSON-schema `finish` outputs (`parallel_review.py`, `security_fanout.py`).
3. **Deep Reasoning (`/boost`):** Escalate race conditions, subtle algorithm defects, and multi-hypothesis bugs.
4. **Swarm (`/swarm`) & Teamwork (`/teamwork`):** Shared `@mention` board with `@verifier` and `workspace: "share"` for concurrent sub-tasks, or multi-milestone projects with `Sentinel`, `Critic`, `Challenger`, `Auditor`, and `Success Auditor` gates.

---

## 5. Lifecycle Hooks Contract (`.agents/hooks.json`)

Antigravity passes camelCase JSON on stdin (`conversationId`, `workspacePaths`, `cwd`, `hookEventName`, `toolCall`, `continuationActive`) and expects JSON stdout:

- `SessionStart` (`session-start.mjs`, enabled): returns `injectSteps[].systemMessage` summarizing `.awf/manifest.json` and `.planning/STATE.md`.
- `PreToolUse` (`pre-tool-safety.mjs`, opt-in): returns `{ decision: "allow" | "deny" | "ask", reason }`.
- `Stop` (`stop-gate.mjs`, opt-in): checks `continuationActive` first (`allow` immediately to avoid loops), otherwise validates `.agents/artifacts/current` when present.

---

## 6. Headless CLI, Automations & Model Ownership

- **Headless CLI:** `agy -p "<prompt>" --output-format json --print-timeout 5m --sandbox` (used in `scripts/ci/auto-fix-issue.mjs`).
- **Scheduled Automations:** Configure recurring jobs under `~/.gemini/config/sidecars/<id>/sidecar.json` based on `.agents/examples/daily-pr-triage.sidecar.json`.
- **Interactive Visuals:** Use `generative_ui` (HTML widgets) or MCP Apps (`ui://` HTML resources).
- **Model Ownership:** AWF uses tier/role names (`inherit`, `pro`, `flash`, `flash_lite`) and leaves model selection exclusively to the user and client.
