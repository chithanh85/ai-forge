# AWF Enterprise Template v5.0 (Antigravity-Native)

> 🇻🇳 [Đọc README tiếng Việt](README.md)

**AWF Enterprise Template v5.0** (`awf-enterprise-template`, `package.json` `5.0.0`) is a disciplined software engineering workflow template built natively (**Antigravity-Native**) for the entire **Google Antigravity** ecosystem: `Antigravity App`, `Antigravity CLI (agy)`, `Antigravity IDE & Extensions`, and `Antigravity Python SDK (google-antigravity)`.

The repository provides a single canonical operating policy ([.awf/policy/core.md](.awf/policy/core.md)), project-local manifest configuration ([.awf/manifest.json](.awf/manifest.json)), a complete `.agents/` customization suite (49 Agent Skills, 22 Custom Subagents, 3 trigger-validated Rules, Lifecycle Hooks, MCP Config, and Discovery Manifests), GitHub Actions AI CI/CD pipelines, and evidence-backed verification gates.

> **Honest design boundary:** AWF is **not** a model router, does not promise unattended software delivery without human oversight, and never disables Antigravity's native sandbox, permission grants, or approval policies.

---

## Architecture overview

```mermaid
flowchart TD
    Core[".awf/policy/core.md + .awf/manifest.json (schema v2)"] --> Engine["scripts/awf/{init,sync,configure,doctor,exec}.mjs"]
    Engine -->|sync managed region| Gemini["GEMINI.md (Plain Markdown <= 24 KB)"]
    Engine -->|reconcile opt-in MCP| McpCfg[".agents/mcp_config.json"]
    Engine -->|validate 12 checks| Doctor["AWF Doctor (0-100)"]

    Discovery["Google Antigravity Discovery (.agents/)"] --> Rules["3 Rules (.agents/rules/*.md)"]
    Discovery --> Skills["49 Agent Skills (.agents/skills/*/SKILL.md)"]
    Discovery --> Agents["22 Custom Subagents (.agents/agents/*.md)"]
    Discovery --> Hooks["Lifecycle Hooks (.agents/hooks.json -> .agents/scripts/hooks/*.mjs)"]
    Discovery --> Manifests["Discovery Manifests ({skills,rules,agents,plugins}.json)"]

    Skills --> Workflows["Dynamic Workflows (run_workflow Python)"]
    OrchMode["Native Antigravity Orchestrator (Planner <-> Executor)"] --> Isolation["Worktree Isolation (Workspace branch/share & worktree_runner.py)"]
    Agents --> Isolation

    Isolation --> Gates["Verification & Gates (.agents/scripts/{checklist,verify_all,wiki_lint}.py)"]
    Gates --> Artifacts[".agents/artifacts/<run-id>/ (5 JSON Schemas)"]
    Gates --> CI[".github/workflows/{pr-check,ai-pr-review,auto-fix-issues,post-merge-followup}.yml"]
```

For full architectural contracts across all six layers, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## What changed in v5.0

1. **Canonical `.agents/` + `GEMINI.md` Layout:**
   - Removes legacy multi-client files (`CLAUDE.md`, `AGENTS.md`, `.codex/`, `.claude/`, `.mcp.json`, Clawpatch, Rune) and deprecated `.agent/workflows/*.md`.
   - Preserves `.agent/` read fallbacks in [checklist.py](.agents/scripts/checklist.py), [session_manager.py](.agents/scripts/session_manager.py), [run_evals.py](.agents/evals/run_evals.py), and [optimize.mjs](scripts/maintenance/optimize.mjs) for smooth migration of older repositories.
2. **49 Agent Skills + Python Dynamic Workflows (`run_workflow`):**
   - Repeatable orchestration processes (`/brainstorm`, `/ba-pipeline`, `/awf-plan`, `/review-plan`, `/design`, `/code`, `/debug`, `/test`, `/audit`, `/optimize`, `/deploy`, `/fix-issues`, `/setup-services`, `/setup-teleport`) live as 1-level Agent Skills under `.agents/skills/<name>/SKILL.md` (`<= 24 KB` body, `<= 1024` char description).
   - Multi-agent fan-out/fan-in workflows run through Python `run_workflow` scripts: [parallel_review.py](.agents/skills/review-plan/workflows/parallel_review.py) and [security_fanout.py](.agents/skills/audit/workflows/security_fanout.py).
3. **22 Antigravity-Compliant Custom Subagents:**
   - Split cleanly between **6 read-only planners/reviewers** and **16 sandboxed specialist writers** (`commandExecutionPolicy: sandbox`).
   - Every subagent declares only verified Antigravity tool identifiers (`read_file`, `edit_file`, `write_file`, `run_command`, `manage_task`, `search_web`, `send_message`).
4. **Rules, Lifecycle Hooks, MCP Config & Discovery Manifests:**
   - Root `GEMINI.md` carries no BOM and no YAML frontmatter; modular rules under `.agents/rules/` enforce YAML `trigger` metadata (`always_on` in [rationalization-prevention.md](.agents/rules/rationalization-prevention.md) and [awf-routing-and-gates.md](.agents/rules/awf-routing-and-gates.md); `model_decision` in [antigravity-capabilities.md](.agents/rules/antigravity-capabilities.md)).
   - `.agents/hooks.json` enables `awf-session-context` (`SessionStart` state loader) alongside opt-in `awf-git-force-guard` (`PreToolUse`) and `awf-stop-checklist` (`Stop`), resolving command paths relative to `.agents/`.
   - `.agents/mcp_config.json` defaults to empty (`{"mcpServers": {}}`) and is reconciled by [configure.mjs](scripts/awf/configure.mjs) when `integrations.gitnexus` is toggled (`gitnexus@1.6.10`; `@latest` and legacy `sseUrl`/`httpUrl` are rejected by Doctor).
5. **Headless `agy` CI Auto-Fix & Fork Security:**
   - [auto-fix-issue.mjs](scripts/ci/auto-fix-issue.mjs) executes `agy -p --output-format json --print-timeout 5m --sandbox` after path-traversal checks and XML delimiter escaping.
   - [ai-pr-review.yml](.github/workflows/ai-pr-review.yml) runs on `pull_request_target` using base SHA checkout, fork blocks, and actor whitelist enforcement.
6. **Google Antigravity Native `Orchestrator` Mode:**
   - Integrates Antigravity's dual-model **Orchestrator** (`Planner ↔ Executor` loop inside one conversation via `exit_plan_mode` / `enter_plan_mode`, `[plan review]` cadence, and explicit `Re-plan if:` triggers) into [.awf/policy/core.md](.awf/policy/core.md), [GEMINI.md](GEMINI.md), [.agents/rules/antigravity-capabilities.md](.agents/rules/antigravity-capabilities.md), `/awf-plan`, and `/code`.
   - Clearly separates **Native `Orchestrator` Mode** (configured in App `Settings > Models > Orchestrator Settings` or CLI `/model` & `agy --model "Orchestrator (...)"`) from the custom multi-domain coordinator subagent [.agents/agents/orchestrator.md](.agents/agents/orchestrator.md) (`subagent: true`, `mainAgent: false`).

---

## Repository layout

```text
.
├── .awf/
│   ├── README.md                       Overview of .awf/ ownership and boundaries
│   ├── manifest.json                   Project-local AWF v5.0 schema v2 manifest
│   └── policy/core.md                  Canonical operating policy (Antigravity-Native)
├── .agents/
│   ├── agents/                         22 Custom Subagents (.md + YAML frontmatter)
│   ├── skills/                         49 Agent Skills (<name>/SKILL.md, references/, scripts/, workflows/)
│   ├── rules/                          3 Modular Rules (always_on / model_decision)
│   ├── hooks.json                      Lifecycle hooks (SessionStart enabled; PreToolUse & Stop opt-in)
│   ├── mcp_config.json                 Project MCP config (pinned versions; empty by default)
│   ├── skills.json / rules.json / agents.json / plugins.json
│   ├── schemas/artifacts/              5 JSON Schemas for the artifact gate
│   ├── scripts/                        checklist.py, verify_all.py, wiki_lint.py, plan_hydrate.py,
│   │                                   session_manager.py, worktree_runner.py, obsidian_graph.py,
│   │                                   hooks/*.mjs (3 scripts), qa/*.py (3 scripts)
│   ├── evals/                          dataset.json, graders.py, run_evals.py (AI Eval Suite)
│   ├── artifacts/                      Task evidence runs (gitignored except README.md)
│   └── examples/daily-pr-triage.sidecar.json  Scheduled Automation template (--reuse-conversation)
├── .github/workflows/                  pr-check.yml, ai-pr-review.yml, auto-fix-issues.yml, post-merge-followup.yml
├── .husky/                             pre-commit, commit-msg, pre-push
├── .planning/                          PROJECT.md, STATE.md, REQUIREMENTS.md, ROADMAP.md, MILESTONES.md
├── credentials/                        credentials.example.toml, telegram.env.example
├── envs/                               .env.example, .env.local.example, .env.test.example
├── docs/                               ARCHITECTURE, GETTING_STARTED, OPERATIONS, INTEGRATIONS,
│                                       FEATURE_INTAKE, TEST_MATRIX, DEBT_LEDGER, wiki/, templates/, adr/
├── scripts/
│   ├── awf/                            init.mjs, sync.mjs, configure.mjs, doctor.mjs, exec.mjs
│   ├── ci/                             ai-pr-review.mjs, auto-fix-issue.mjs, helpers/review-parser.mjs
│   ├── deploy/                         install-github-runner.sh
│   └── maintenance/                    debt_scanner.py, env_parity_check.py, optimize.mjs, skillify.py
├── second-brain/README.md              Second Brain MCP + local_brain.py fallback boundary
├── tests/                              13 Vitest suites (78 test cases)
├── Dockerfile & docker-compose.yml     Production container & local PostgreSQL 16 template
├── GEMINI.md                           Root Antigravity rule (managed block synced via sync.mjs)
├── SECURITY.md                         Security policy & trust boundaries
├── package.json                        Scripts & devDependencies (ESLint 9, TS 5.4, Vitest 3)
├── setup-enterprise.ps1                Windows PowerShell bootstrapper
└── setup-enterprise.sh                 Linux / macOS / WSL bootstrapper
```

---

## Quick start

Prerequisites: **Node.js 18+**, **Python 3.10+**, **Git**, and your target repository's package manager (`npm`, `pnpm`, `yarn`, or `bun`).

### Windows PowerShell

```powershell
git clone https://github.com/chithanh85/ai-forge.git my-project
cd my-project
.\setup-enterprise.ps1 -ProjectName my-project
```

### Linux / macOS / WSL

```bash
git clone https://github.com/chithanh85/ai-forge.git my-project
cd my-project
bash ./setup-enterprise.sh --project-name my-project
```

Common flags: `-SkipGit` / `--skip-git`, `-SkipDeps` / `--skip-deps`, `-EnableBrain` / `--enable-brain`, `-EnableGitNexus` / `--enable-gitnexus`, `-EnableCodebaseMemory` / `--enable-codebase-memory`, `-NonInteractive` / `--non-interactive`.

Direct repo-local bootstrap without the launcher:

```bash
node scripts/awf/init.mjs --project-name my-project --root .
node scripts/awf/doctor.mjs --root .
```

See [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md) for post-bootstrap customization steps.

---

## Core command reference

### AWF CLI Engine (`scripts/awf/*.mjs`)

| Command                                                                              | Purpose                                                                                                  |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `node scripts/awf/init.mjs --project-name <name> --root .`                           | Detect package manager, hydrate `package.json` / `.planning/*`, write `.awf/manifest.json` & `GEMINI.md` |
| `node scripts/awf/sync.mjs --root .`                                                 | Regenerate the `awf:managed` block inside `GEMINI.md` while preserving project notes                     |
| `node scripts/awf/doctor.mjs --root .`                                               | Run 12 configuration & health checks, scoring `0–100` (exits 1 on any `FAIL`)                            |
| `node scripts/awf/configure.mjs --root . --integration K=V`                          | Toggle `second_brain`, `gitnexus`, `teleport`, `codebase_memory` and sync `.agents/mcp_config.json`      |
| `node scripts/awf/exec.mjs <install\|lint\|typecheck\|test\|build\|format> --root .` | Execute logical quality commands resolved from `.awf/manifest.json`                                      |

### Source repository verification commands

```bash
npm ci                    # Install devDependencies
npm run format:check      # Check Prettier formatting
npm run lint              # Run ESLint 9
npm run typecheck         # Run strict TypeScript check (tsc --noEmit)
npm test                  # Run all 13 Vitest suites (78 tests)
npm run wiki:lint         # Validate all links in docs/wiki-index.md & docs/wiki/
npm run check:env-parity  # Verify key parity across envs/*.example
node scripts/awf/doctor.mjs --root .
```

> **Note on `build`:** Because this repository is a framework/template rather than a shipped application, `build` is intentionally a placeholder (`echo 'Configure your build here'`). Doctor flags it as **WARN**; never report a placeholder build as production build proof.

---

## 49 Agent Skills & 22 Custom Subagents

### 14 Workflow Skills paired with Native Antigravity

| Workflow Area      | AWF Skill (`.agents/skills/`)                                      | Native Antigravity Feature                                                           |
| ------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Ideation & BA      | `/brainstorm`, `/ba-pipeline`                                      | `/grill-me`, `ask_question`                                                          |
| Planning           | `/awf-plan` (split phases + 5-part contract)                       | **Orchestrator** (Planner ↔ Executor), `/plan`, `/grill-me`                          |
| Review & Design    | `/review-plan` (`parallel_review.py`), `/design`                   | `run_workflow`, `generative_ui`                                                      |
| Implementation     | `/code` (TDD + Self-Healing + `enter_plan_mode` + 5-Artifact Gate) | `Orchestrator`, `invoke_subagent` (`Workspace: branch/share`), `/swarm`, `/teamwork` |
| Debug & Optimize   | `/debug` (4-phase MRE), `/optimize` (`optimize.mjs` Git ratchet)   | `/boost` (deep reasoning), `/btw`, `/compact`                                        |
| Testing & Security | `/test`, `/audit` (`security_fanout.py`), `/vbs-scan-security`     | `/browser` (`browser` subagent), `.agents/hooks.json`                                |
| Ops & CI           | `/deploy`, `/fix-issues`, `/setup-services`, `/setup-teleport`     | `/automation` (`sidecar.json`), `/schedule`, `/plugin`, `/learn`                     |

### 35 Domain & Engineering Skills

- **Product, BA & Process:** `ba-zone-user-story-ac-writer`, `use-case-writer`, `plan-writing`, `behavioral-modes`, `parallel-agents`, `auto-memory`, `obsidian-knowledge`, `documentation-templates`
- **Architecture, APIs, Data & Languages:** `system-design`, `api-patterns`, `database-design`, `clean-code`, `nodejs-best-practices`, `python-patterns`, `rust-pro`, `mcp-builder`, `i18n-localization`, `game-development`
- **Testing, Debugging & Performance:** `tdd-workflow`, `testing-patterns`, `webapp-testing`, `advanced-debugging-tactics`, `performance-profiling`, `code-review-checklist`
- **Security & Red Team:** `vbs-scan-security`, `vulnerability-scanner`, `red-team-tactics`
- **Infra, OS, Browser & SEO:** `deployment-procedures`, `server-management`, `powershell-windows`, `bash-linux`, `browser-ops`, `teleport-bridge`, `seo-fundamentals`, `geo-fundamentals`

### 22 Custom Subagents (`.agents/agents/`)

- **6 Read-Only Scouts & Reviewers** (`read_file`, `run_command`, `manage_task`, `search_web`, `send_message`): `explorer-agent`, `project-planner`, `product-manager`, `product-owner`, `architecture-reviewer`, `experience-reviewer`.
- **16 Sandboxed Specialist Writers** (+ `edit_file`, `write_file`, `commandExecutionPolicy: sandbox`): `orchestrator`, `backend-specialist`, `frontend-specialist`, `database-architect`, `mobile-developer`, `game-developer`, `test-engineer`, `qa-automation-engineer`, `debugger`, `code-archaeologist`, `performance-optimizer`, `security-auditor`, `penetration-tester`, `devops-engineer`, `documentation-writer`, `seo-specialist`.

---

## Quality gates & 5-Artifact contract

Non-trivial `/awf-plan`, `/code`, and `/debug` runs maintain five schema-validated JSON files under `.agents/artifacts/<run-id>/`:

```text
context-snippets.json       risk-gate.json            verification.json
review-decision.json        adversarial-validation.json
```

```bash
python .agents/scripts/checklist.py . --core   # Bootstrap/core checks (5 gates: Lint, TypeCheck, Tests, Env Parity, Wiki Lint)
python .agents/scripts/checklist.py .          # Standard task check (6 gates including Artifact Gate)
python .agents/scripts/verify_all.py           # Full checklist + AI Agent Eval Suite (3 cases)
```

---

## Documentation index

Start at [docs/README.md](docs/README.md):

- [Architecture Specification](docs/ARCHITECTURE.md) — 6-layer architecture, Mermaid diagrams, schemas & CI/CD loops
- [Getting Started](docs/GETTING_STARTED.md) — Bootstrap steps, flags, post-init customization
- [Operations Manual](docs/OPERATIONS.md) — Day-to-day commands, Doctor, Checklist, Plan Hydration, Hooks, Worktrees, Ratchet
- [Integrations](docs/INTEGRATIONS.md) — MCP, MCP Apps, GitNexus, Second Brain, Browser, Automations, Teleport, `agy` CI
- [Feature Intake](docs/FEATURE_INTAKE.md) — Tiny / Normal / High-Risk classification
- [Test Matrix](docs/TEST_MATRIX.md) — Behavior-to-test traceability
- [Antigravity Guide](docs/wiki/antigravity.md) — Deep dive across 4 surfaces, 49 skills, 22 subagents & hooks
- [Knowledge Index](docs/wiki-index.md) — Wiki & engineering convention index
- [Security Policy](SECURITY.md) — Trust boundaries, fork guard, secrets & disclosure policy

> `docs/plans/completed/` and dated entries under `docs/wiki/lessons/` are **historical evidence**, not the active v5.0 specification.
