# AWF v5.0 Architecture Specification (Antigravity-Native)

## 1. Goal & Design Principles

AWF v5.0 provides a portable, evidence-backed software engineering workflow built natively for **Google Antigravity** (`Antigravity App`, `Antigravity CLI agy`, `Antigravity IDE & Extensions`, and `Antigravity Python SDK`) without coupling the target repository to one package manager or hard-coded vendor model.

Core design boundaries:

- **Single ecosystem focus:** All workspace customizations standardize on `GEMINI.md` and `.agents/` rather than maintaining parallel `.claude/`, `.codex/`, `.mcp.json`, or `AGENTS.md` files.
- **Model neutrality:** AWF routes work by semantic capability (`inherit`, `pro`, `flash`, `flash_lite`) rather than hard-coding vendor model identifiers inside shared rules, skills, or subagents.
- **Capability detection & graceful degradation:** Optional integrations (`gitnexus`, `second_brain`, `teleport`, `codebase_memory`, `chrome-devtools-mcp`, `playwright`) enrich workflows when available without breaking core flows when absent.
- **Honest verification:** Evidence artifacts, real command execution, and passing automated tests outrank subagent claims or placeholder build stubs.
- **Non-goals:** AWF is not a model router, never promises unattended delivery without human governance, and never overrides Antigravity's native sandbox, permission grants, or approval policies.

---

## 2. Source-of-Truth Hierarchy

When evaluating rules or instructions, resolve conflicts in strict descending order:

1. **Project-local user rules** explicitly overriding AWF defaults for a workspace or session.
2. **`.awf/policy/core.md`** for the canonical AWF operating policy.
3. **`.awf/manifest.json` (`schema_version: 2`)** for project identity, Antigravity surface metadata, resolved package manager/commands, and integration flags.
4. **`GEMINI.md` & `.agents/rules/*.md`** for active Antigravity workspace rules and triggers.
5. **`.agents/skills/*/SKILL.md` & `.agents/agents/*.md`** for domain playbooks, workflows, and specialist subagent contracts.
6. **Historical records (`docs/plans/completed/`, `docs/wiki/lessons/`)** solely as background context — never as current operational specs.

---

## 3. System Architecture (6 Layers)

```mermaid
flowchart TD
    L1["Layer 1: AWF Engine (.awf/ + scripts/awf/)"] --> L2["Layer 2: Antigravity Discovery (GEMINI.md + .agents/)"]
    L2 --> L3["Layer 3: Planning & 4-Tier Execution (.planning/ + docs/plans/ + worktrees)"]
    L3 --> L4["Layer 4: Verification, 5-Artifact Gate & AI Evals (.agents/scripts/ + .agents/evals/)"]
    L4 --> L5["Layer 5: Knowledge & State Boundaries (docs/ + second-brain/ + checkpoints)"]
    L4 --> L6["Layer 6: CI/CD & Closed-Loop Auto-Fix (.github/workflows/ + scripts/ci/)"]
```

---

## 4. Layer 1 — AWF Engine & Manifest Schema v2

Project configuration lives in `.awf/manifest.json` (`schema_version: 2`) managed by `scripts/awf/*.mjs`:

```json
{
  "schema_version": 2,
  "project": { "name": "awf-enterprise-template" },
  "platform": {
    "target": "antigravity",
    "customization_root": ".agents",
    "surfaces": ["app", "cli", "ide", "sdk"]
  },
  "toolchain": {
    "package_manager": "npm",
    "commands": {
      "install": "npm ci",
      "test": "npm test",
      "lint": "npm run lint",
      "typecheck": "npm run typecheck",
      "build": "npm run build",
      "format": "npm run format"
    }
  },
  "integrations": {
    "gitnexus": false,
    "second_brain": false,
    "teleport": false,
    "codebase_memory": false
  }
}
```

### Toolchain detection order (`init.mjs` & `doctor.mjs`)

Both `scripts/awf/init.mjs` (`detectPackageManager`) and `scripts/awf/doctor.mjs` (`detectManager`) resolve the repository package manager identically in this order:

1. `pnpm-lock.yaml` -> `pnpm`
2. `yarn.lock` -> `yarn`
3. `bun.lock` or `bun.lockb` -> `bun`
4. `package-lock.json` -> `npm`
5. `package.json#packageManager` (`npm`, `pnpm`, `yarn`, or `bun` prefix before `@`)
6. `npm` fallback

### Sync, Configure, Exec & Doctor mechanics

- **`scripts/awf/sync.mjs`**: Replaces only the managed region delimited by `<!-- awf:managed:start -->` and `<!-- awf:managed:end -->` in `GEMINI.md`, stripping any accidental UTF-8 BOM or YAML frontmatter while preserving project-authored notes outside the markers.
- **`scripts/awf/configure.mjs`**: Updates `manifest.integrations` booleans, reconciles `.agents/mcp_config.json` (adding pinned `gitnexus@1.6.10` stdio MCP when `gitnexus=true` and removing `mcpServers.gitnexus` when `false`), and invokes `syncAwf`.
- **`scripts/awf/exec.mjs`**: Resolves `<install|lint|typecheck|test|build|format>` from `.awf/manifest.json` and runs via shell without hard-coding a package manager inside workflows.
- **`scripts/awf/doctor.mjs`**: Evaluates 12 checks (`manifest`, `package-manager`, `adapter:GEMINI.md`, `legacy-clean`, `rules`, `subagents`, `skills`, `hooks`, `mcp-config`, `unsafe-bypass`, `model-pins`, `build`). Score is computed as `max(0, 100 - (WARN * 1 + FAIL * 3) * 5)`; any `FAIL` sets exit code `1`.

---

## 5. Layer 2 — Antigravity Discovery Surface (`.agents/` + `GEMINI.md`)

| Surface             | Disk Path                                    | Contract Enforced by `doctor.mjs` & Tests                                                                                                                     |
| ------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root Rule           | `GEMINI.md`                                  | Plain Markdown (`<= 24,000` bytes), single `awf:managed` block, **no BOM and no YAML frontmatter**                                                            |
| Modular Rules       | `.agents/rules/*.md`                         | YAML `trigger` required (`always_on`, `model_decision` + `description`, `glob` + `globs`, `manual`), `<= 24,000` bytes                                        |
| Agent Skills        | `.agents/skills/<name>/SKILL.md`             | 1-level scan only, matching `name`, `description <= 1024` chars, body `<= 24,000` bytes                                                                       |
| Custom Subagents    | `.agents/agents/<name>.md`                   | Only valid Antigravity tool names; workspace `skills/<name>` must exist; no concrete numbered model IDs                                                       |
| Lifecycle Hooks     | `.agents/hooks.json`                         | Valid events (`SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`, `Stop`); `./`/`../` targets resolved from `.agents/` must exist |
| MCP Config          | `.agents/mcp_config.json`                    | Pinned versions (no `@latest`), Stdio or Streamable HTTP `url`/`serverUrl` (no `sseUrl`/`httpUrl`); matches `integrations.gitnexus`                           |
| Discovery Manifests | `.agents/{skills,rules,agents,plugins}.json` | Default `{"entries": []}`; populated with `entries`, `inherits`, `include_only`, `exclude` only for external customization directories                        |

### Lifecycle Hook Execution Flow (`.agents/hooks.json`)

- **Command path resolution:** Antigravity executes hook commands relative to `.agents/`, so `node ./scripts/hooks/*.mjs` targets `.agents/scripts/hooks/*.mjs`.
- **`awf-session-context` (`SessionStart`, `enabled: true`):** [session-start.mjs](.agents/scripts/hooks/session-start.mjs) reads camelCase JSON input (`workspacePaths`, `cwd`), loads project name from `.awf/manifest.json` and top lines of `.planning/STATE.md`, and emits `injectSteps[].systemMessage`.
- **`awf-git-force-guard` (`PreToolUse` on `run_command`, `enabled: false` opt-in):** [pre-tool-safety.mjs](.agents/scripts/hooks/pre-tool-safety.mjs) blocks force pushes (`git push --force`/`-f`) to `main`/`master` (`decision: "deny"`) and optionally blocks `git reset --hard` when `AWF_STRICT_GIT_GUARD=1`.
- **`awf-stop-checklist` (`Stop`, `enabled: false` opt-in):** [stop-gate.mjs](.agents/scripts/hooks/stop-gate.mjs) immediately returns `allow` when `continuationActive` is true (preventing infinite stop loops) or when `.agents/artifacts/current` is absent; when `.agents/artifacts/current` exists, it enforces non-blocking validation of the 5 artifacts.

---

## 6. Layer 3 — Risk Routing, Split Plans & 4-Tier Execution

### Feature Intake & Split Plans

1. [FEATURE_INTAKE.md](FEATURE_INTAKE.md) scores 7 risk factors into three lanes: **Tiny (`0`)**, **Normal (`1–2`)**, and **High-Risk (`3+`)**.
2. Non-trivial plans live under `docs/plans/active/<slug>/` with `index.md`, `phase-01-*.md`, and `current-phase.txt`.
3. `.agents/scripts/plan_hydrate.py` (`list`, `status`, `context`, `set-phase`) loads only the active phase into context, searching `<slug>`, `active/<slug>`, `completed/<slug>`, and `backlog/<slug>` safely inside `docs/plans/`.

### Dual-Model `Orchestrator` Mode (Single-Conversation Loop)

Google Antigravity's built-in **Orchestrator** mode pairs a deep reasoning **Planner** model with a fast **Executor** model inside one conversation (`Settings > Models > Orchestrator Settings` in App, or `/model` / `agy --model "Orchestrator (...)"` in CLI; standalone `--effort` / `/effort` overrides do not apply):

1. **Planner turn:** Explores read-only, verifies the 5-part contract and risk lane, embeds manifest-resolved commands (`node scripts/awf/exec.mjs <key>`, `checklist.py`), defines explicit `Re-plan if:` triggers, and hands off via `exit_plan_mode`.
2. **Executor turn:** Applies TDD edits and produces artifacts; handles one local retry cleanly, and hands control straight back via `enter_plan_mode` (never improvising) if a verification step fails twice, a plan assumption breaks, a `Re-plan if:` condition appears, or a periodic `[plan review]` checkpoint triggers.

Single-conversation `Orchestrator` stays active across turns by default and composes naturally with the 4 parallel multi-agent tiers below whenever independent subtasks benefit from concurrent execution.

### 4-Tier Antigravity Orchestration & Coordinator Subagent

- **Tier 1 — Background Subagents (`invoke_subagent` / `send_message`):** 6 read-only scouts/reviewers use `Workspace: "inherit"`; 16 sandboxed writers (`commandExecutionPolicy: sandbox`) — including `.agents/agents/orchestrator.md` (`subagent: true`, `mainAgent: false`) for cross-domain dependency coordination and synthesis — use `Workspace: "branch"` or `"share"` for parallel edits.
- **Tier 2 — Dynamic Workflows (`run_workflow`):** Programmatic Python fan-out/fan-in using Antigravity primitives (`phase`, `agent`, `parallel`, `pipeline`, `call_tool`, JSON-schema validation) in `.agents/skills/review-plan/workflows/parallel_review.py` and `.agents/skills/audit/workflows/security_fanout.py`.
- **Tier 3 — Deep Reasoning (`/boost`):** Reserved for concurrency bugs, race conditions, and non-trivial algorithms.
- **Tier 4 — Multi-Agent Swarm (`/swarm`) & Teamwork (`/teamwork`):** Shared message boards with `@verifier` and `workspace: "share"` or multi-milestone pipelines with `Sentinel`/`Auditor` gates.

### Worktree Isolation & Quantitative Ratchet

- `.agents/scripts/worktree_runner.py` creates disposable branches/worktrees strictly confined inside `.tmp/worktrees/<run-id>/`, supports `--allow-dirty` and `--cleanup on-success`, and forwards exact wrapped command exit codes.
- `scripts/maintenance/optimize.mjs` implements an autonomous Git ratchet (`init`, `propose`, `evaluate`, `status`, `finish`) backed by `.agents/optimize-state.json`, reverting failing or unimproved iterations while preserving `.agents/` and `.agent/` state (`git clean -df -e .agents/ -e .agent/`).

---

## 7. Layer 4 — Verification Gates, 5-Artifact Contract & AI Evals

```mermaid
flowchart LR
    Run["Task Execution (.agents/artifacts/<run-id>/)"] --> Core["checklist.py . --core (Lint, TypeCheck, Tests, Env Parity, Wiki Lint)"]
    Core --> Gate["Artifact Gate (5 JSON Schemas + Secret Scan)"]
    Gate --> Eval["verify_all.py -> run_evals.py (3 Behavioral Graders)"]
    Eval --> Pass["Verified Completion"]
```

- **`checklist.py` Run Selection Order:** `AWF_ARTIFACT_RUN_ID` -> `.agents/artifacts/current` -> latest modified run directory under `.agents/artifacts/` (with automatic read fallback to legacy `.agent/artifacts/` when primary runs are absent).
- **5 Required Evidence Schemas (`.agents/schemas/artifacts/`):**
  - `context-snippets.schema.json` (`sources` inspected)
  - `risk-gate.schema.json` (`decision` not blocking)
  - `verification.schema.json` (`commands` run and passing)
  - `review-decision.schema.json` (`decision` in `APPROVE`/`APPROVED`/`PASS`, every entry in `reviewers` scoring `>= 3`)
  - `adversarial-validation.schema.json` (`decision == "PASS"`, non-empty `rationalization_checks`)
- **AI Eval Suite (`.agents/evals/`):** `verify_all.py` runs `checklist.py` followed by `run_evals.py`, evaluating `dataset.json` test cases (`code_quality_standards`, `python_data_pipeline`, `artifact_contract`) via AST/regex/behavioral graders in `graders.py`.

---

## 8. Layer 5 — Runtime State vs Versioned Truth

| Artifact Type       | Location                                                       | Git Tracked   | Purpose                                                          |
| ------------------- | -------------------------------------------------------------- | ------------- | ---------------------------------------------------------------- |
| Canonical policy    | `.awf/policy/core.md`, `.awf/manifest.json`                    | Yes           | Governing rules, schema v2 project config, logical commands      |
| Project identity    | `.planning/{PROJECT,STATE,REQUIREMENTS,ROADMAP,MILESTONES}.md` | Yes           | Bootstrapped overview and current session state                  |
| Durable ADRs & Wiki | `docs/adr/`, `docs/wiki/`, `docs/wiki-index.md`                | Yes           | Architectural decisions & engineering knowledge graph            |
| Task evidence       | `.agents/artifacts/<run-id>/`                                  | Gitignored    | 5-artifact gate evidence (`README.md` tracked)                   |
| Session checkpoints | `.agents/checkpoints/<run-id>/checkpoint.json`                 | Gitignored    | Command traces and pause/resume snapshots (`session_manager.py`) |
| Optimization state  | `.agents/optimize-state.json`, `.harness-state/`               | Gitignored    | Ephemeral ratchet & cleanup preview state                        |
| Optional memory     | `second-brain` MCP / `local_brain.py`                          | Remote / Wiki | Recall assistance only; Git source outranks remote memory        |

---

## 9. Layer 6 — CI/CD & Closed-Loop Auto-Fix (`agy`)

```mermaid
sequenceDiagram
    participant PR as Pull Request
    participant PRCheck as pr-check.yml
    participant AIReview as ai-pr-review.yml
    participant Issue as GitHub Issue (auto-fixable)
    participant AutoFix as auto-fix-issues.yml

    PR->>PRCheck: Runs lint:check, typecheck, wiki:lint, npm test
    PR->>AIReview: pull_request_target checks fork guard + base SHA
    AIReview->>PR: Posts review via review-parser.mjs
    AIReview->>Issue: Creates BLOCKING issue for whitelisted actor
    Issue->>AutoFix: Triggers auto-fix-issue.mjs on self-hosted runner
    AutoFix->>PR: Verifies path, runs agy -p --sandbox, opens fix PR
```

- **Standard PR Checks (`.github/workflows/pr-check.yml`):** Runs on `ubuntu-latest` for every PR to `main` (`npm run lint:check`, `npm run typecheck`, `python .agents/scripts/wiki_lint.py --strict`, `npm test`).
- **AI PR Review (`.github/workflows/ai-pr-review.yml` + `scripts/ci/ai-pr-review.mjs`):** Uses `pull_request_target` with base SHA checkout (`persist-credentials: false`), skips forks when creating issues, enforces `AI_PR_REVIEW_ACTOR_WHITELIST`, and validates JSON structure strictly through `scripts/ci/helpers/review-parser.mjs`.
- **Headless Antigravity Auto-Fix (`.github/workflows/auto-fix-issues.yml` + `scripts/ci/auto-fix-issue.mjs`):** Validates `agy --version`, blocks path-traversal sequences (`validateFilePath`), wraps untrusted issue/diff text in escaped XML tags (`escapeXmlDelimiters`), executes `agy -p --output-format json --print-timeout 5m --sandbox` inside the workspace root, and opens a reviewable PR.
- **Post-Merge Follow-up (`.github/workflows/post-merge-followup.yml`):** Template workflow on pushes to `main` (runs a `self-hosted` health-check hook after deploy and opens a `deploy-failure` issue if customized checks fail).
