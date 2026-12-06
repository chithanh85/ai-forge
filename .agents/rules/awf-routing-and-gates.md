---
trigger: always_on
description: "AWF v5.0 specialist routing, skill slash commands, native Antigravity commands, and 5-artifact verification gate."
---

# AWF v5.0 Routing & Gates (Antigravity-Native)

## 1. Specialist Subagents (`.agents/agents/`)

Delegate specialized or parallel work via `invoke_subagent` (or `run_workflow`) using exact Antigravity agent names:

| Domain                    | Agent(s)                                                                      | Scope                                    |
| ------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------- |
| Coordination & Legacy     | `orchestrator`, `code-archaeologist`                                          | Multi-domain subagent synthesis / legacy |
| Discovery / Research      | `explorer-agent`                                                              | Read-only codebase mapping               |
| Planning / Product        | `project-planner`, `product-manager`, `product-owner`                         | Split plans, specs, backlog              |
| Plan Review Gate          | `architecture-reviewer` + `experience-reviewer`                               | Parallel scored plan review              |
| Backend / API / DB        | `backend-specialist`, `database-architect`                                    | Server routes, services, schemas         |
| Frontend / Mobile         | `frontend-specialist`, `mobile-developer`                                     | UI components, responsive & mobile UX    |
| QA / Testing              | `test-engineer`, `qa-automation-engineer`                                     | Unit, integration, E2E & Playwright      |
| Security / Audit          | `security-auditor`, `penetration-tester`                                      | Threat review, `vbs-scan-security`       |
| Debugging / Perf          | `debugger`, `performance-optimizer`                                           | Root cause MRE, profiling, `/optimize`   |
| Infra / Docs / SEO / Game | `devops-engineer`, `documentation-writer`, `seo-specialist`, `game-developer` | CI/CD, explicit docs, SEO/GEO, games     |

## 2. AWF Skill Slash Commands (`.agents/skills/`)

| Command           | Purpose                                                                        |
| ----------------- | ------------------------------------------------------------------------------ |
| `/brainstorm`     | Socratic Gate, options analysis, 5-Persona Debate                              |
| `/ba-pipeline`    | Brainstorm → Use Cases → User Stories + Gherkin ACs → Split Plan               |
| `/awf-plan`       | 5-part AWF contract, `risk-gate.json`, and split phase files                   |
| `/review-plan`    | Parallel `architecture-reviewer` + `experience-reviewer` gate (`run_workflow`) |
| `/design`         | DB schema, API contracts, ADRs, Mermaid & `generative_ui`                      |
| `/code`           | TDD Red-Green-Refactor, isolated worktrees, Self-Healing, 5-artifact gate      |
| `/debug`          | Scout & Diagnose gate, MRE, regression test, `/boost` escalation               |
| `/test`           | Manifest test suite + `browser` subagent UI verification                       |
| `/audit`          | Security scan (`vbs-scan-security`) + `run_workflow` fan-out                   |
| `/optimize`       | Quantitative Git ratchet optimization (`optimize.mjs`)                         |
| `/deploy`         | Pre-deploy quality, security, env-parity, real build & smoke checks            |
| `/fix-issues`     | Local auto-fix for `auto-fixable` GitHub issues                                |
| `/setup-services` | GitHub & Cloudflare bootstrap via CLI or `browser` subagent                    |
| `/setup-teleport` | Optional Telegram AFK reporting bridge (`../teleport/`)                        |

## 3. Native Antigravity Commands

Combine AWF skills with Antigravity's built-in platform commands:

- **Model Execution & Planning**: **Orchestrator** (dual-model Planner <-> Executor loop via `exit_plan_mode` / `enter_plan_mode`), `/plan` (Plan Mode), `/grill-me` (one-question-at-a-time interview)
- **Autonomy & Multi-Agent**: `/goal`, `/boost` (hard bugs/algorithms), `/swarm` (parallel board), `/teamwork` (multi-milestone teams), `/run-workflow` (Python `run_workflow`), `/browser`
- **Session, Automation & Customization**: `/automation` (recurring `sidecar.json`), `/schedule` (in-session timer/cron), `/btw` (read-only side question), `/compact`, `/learn`, `/generative_ui`, `/plugin`

## 4. Mandatory Gates

- **Command resolution**: Resolve quality commands from `.awf/manifest.json` (`node scripts/awf/exec.mjs <lint|typecheck|test|build|format>`).
- **Rationalization prevention**: Consult `.agents/rules/rationalization-prevention.md` before coding or claiming completion.
- **5-Artifact Gate**: Non-trivial `/awf-plan`, `/code`, and `/debug` runs require `.agents/artifacts/<run-id>/{context-snippets,risk-gate,verification,review-decision,adversarial-validation}.json` verified by `python .agents/scripts/checklist.py .`.
