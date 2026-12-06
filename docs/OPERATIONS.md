# AWF v5.0 Operations Manual

Day-to-day commands, diagnostics, verification gates, hooks, worktrees, and maintenance tools for AWF v5.0 repositories.

---

## 1. Command resolver (`exec.mjs`)

Resolve and run logical commands defined in `.awf/manifest.json`:

```bash
node scripts/awf/exec.mjs install --root .
node scripts/awf/exec.mjs lint --root .
node scripts/awf/exec.mjs typecheck --root .
node scripts/awf/exec.mjs test --root .
node scripts/awf/exec.mjs build --root .
node scripts/awf/exec.mjs format --root .
```

Use logical keys instead of hard-coding `npm` / `pnpm` / `yarn` / `bun` in skills or prompts.

---

## 2. Configuration & Adapter Sync (`sync.mjs`, `configure.mjs`)

### Sync `GEMINI.md`

```bash
node scripts/awf/sync.mjs --root .
```

Updates only the region between `<!-- awf:managed:start -->` and `<!-- awf:managed:end -->` in `GEMINI.md`, strips accidental BOM/YAML frontmatter, and keeps all project notes outside markers intact.

### Toggle optional integrations

```bash
node scripts/awf/configure.mjs --root . --integration gitnexus=true --integration second_brain=true
```

Valid keys: `second_brain`, `gitnexus`, `codebase_memory` (`true` or `false`). Changing `gitnexus` automatically reconciles `.agents/mcp_config.json` and calls `sync.mjs`.

---

## 3. Health Diagnostics (`doctor.mjs`)

```bash
node scripts/awf/doctor.mjs --root .
```

`doctor.mjs` evaluates 12 checks and computes a `0–100` health score (`100 - (WARN*1 + FAIL*3)*5`), exiting `1` on any `FAIL`:

| Check ID            | What it validates                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `manifest`          | `.awf/manifest.json` exists, `schema_version === 2`, `platform.target === "antigravity"`          |
| `package-manager`   | `.awf/manifest.json#toolchain.package_manager` matches lockfiles / `package.json#packageManager`  |
| `adapter:GEMINI.md` | Single `awf:managed` block, no BOM, no YAML frontmatter, `<= 24,000` bytes                        |
| `legacy-clean`      | Absence of `CLAUDE.md`, `AGENTS.md`, `.claude`, `.clawpatch`, `.codex`, `.mcp.json`, `workflows/` |
| `rules`             | Valid YAML frontmatter, `trigger` (`always_on`, `model_decision`, `glob`, `manual`), `<= 24 KB`   |
| `subagents`         | Only valid 7 Antigravity tool identifiers; all workspace `skills/<name>` exist                    |
| `skills`            | 1-level scan only, non-empty `description <= 1024` chars, body `<= 24,000` bytes                  |
| `hooks`             | Valid Antigravity hook event names and local script paths exist (resolved relative to `.agents/`) |
| `mcp-config`        | No `@latest`, no deprecated `sseUrl`/`httpUrl`, reconciled with `integrations.gitnexus`           |
| `unsafe-bypass`     | No safety bypass flags in managed `.agents/` files                                                |
| `model-pins`        | No concrete numbered model identifiers in `.agents/{skills,agents,rules}`                         |
| `build`             | Real build script (`PASS`) vs placeholder (`WARN`)                                                |

---

## 4. Verification Checklist & AI Eval Suite

```bash
python .agents/scripts/checklist.py . --core   # 5 core checks: Lint, TypeCheck, Tests, Env Parity, Wiki Lint
python .agents/scripts/checklist.py .          # 6 checks: Core + Artifact Gate
python .agents/scripts/verify_all.py           # Full checklist + AI Eval Suite
python .agents/evals/run_evals.py              # Standalone 3-case AI Eval Suite
```

`run_evals.py` grades workspace scripts, code quality patterns, and artifact smoke contracts defined in `.agents/evals/dataset.json` via `.agents/evals/graders.py`.

---

## 5. Runtime Artifacts & Session Checkpoints

### Task artifacts (`.agents/artifacts/<run-id>/`)

Non-trivial `/awf-plan`, `/code`, and `/debug` runs maintain five schema-validated JSON files (`context-snippets.json`, `risk-gate.json`, `verification.json`, `review-decision.json`, `adversarial-validation.json`). See [.agents/artifacts/README.md](../.agents/artifacts/README.md) for run selection order (`AWF_ARTIFACT_RUN_ID` -> `current` -> latest mtime, with `.agent/artifacts/` read fallback).

### Session checkpoints (`.agents/scripts/session_manager.py`)

Persists pause/resume JSON state under `.agents/checkpoints/<run-id>/checkpoint.json` (with legacy `.agent/checkpoints/` read fallback):

```bash
python .agents/scripts/session_manager.py checkpoint init --run-id <run-id> --task "<title>" --agent-id worker-1 --agent-role worker
python .agents/scripts/session_manager.py checkpoint show --file .agents/checkpoints/<run-id>/checkpoint.json
```

---

## 6. Split Plan Hydration (`plan_hydrate.py`)

Split plans live under `docs/plans/active/<slug>/` (`index.md`, `phase-XX-*.md`, `current-phase.txt`):

```bash
python .agents/scripts/plan_hydrate.py --plans-dir docs/plans list
python .agents/scripts/plan_hydrate.py --plans-dir docs/plans active <slug>
python .agents/scripts/plan_hydrate.py --plans-dir docs/plans context <slug>
python .agents/scripts/plan_hydrate.py --plans-dir docs/plans set <slug> phase-02-impl.md
```

---

## 7. Lifecycle Hooks (`.agents/hooks.json`)

Hook command paths in `.agents/hooks.json` (e.g., `./scripts/hooks/session-start.mjs`) resolve relative to `.agents/` (mapping to `.agents/scripts/hooks/*.mjs`):

- `awf-session-context` (`SessionStart`, **enabled**): loads `.awf/manifest.json` project name and top lines of `.planning/STATE.md`.
- `awf-git-force-guard` (`PreToolUse`, **opt-in `enabled: false`**): denies force-pushes to `main`/`master`; also denies `git reset --hard` if `AWF_STRICT_GIT_GUARD=1`.
- `awf-stop-checklist` (`Stop`, **opt-in `enabled: false`**): validates `.agents/artifacts/current/` when an operator or workflow maintains `.agents/artifacts/current` pointing to the active `<run-id>` directory, while immediately allowing completion when `continuationActive` is true.

---

## 8. Worktree Isolation & Quantitative Ratchet

### Isolated worktrees

- In Antigravity sessions, use `invoke_subagent(..., Workspace="branch" | "share")` or `/swarm` with `workspace: "share"`.
- For CLI execution inside disposable branches confined to `.tmp/worktrees/<run-id>/`:

```bash
python .agents/scripts/worktree_runner.py run --run-id <run-id> --task "<title>" --agent-id worker-1 --agent-role worker --cleanup on-success -- npm test
python .agents/scripts/worktree_runner.py status --run-id <run-id>
```

### Quantitative optimization ratchet (`optimize.mjs`)

Runs autonomous `init -> evaluate -> commit/revert -> finish` loops persisted in `.agents/optimize-state.json` (cleaning reverted artifacts safely with `git clean -df -e .agents/ -e .agent/`):

```bash
node scripts/maintenance/optimize.mjs init --target <file> --run-cmd "<cmd>" --metric-pattern "<regex>"
node scripts/maintenance/optimize.mjs evaluate
node scripts/maintenance/optimize.mjs finish
```

---

## 9. Maintenance, QA & CI Runner Scripts

| Task                       | Command                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Wiki strict check          | `npm run wiki:lint` (`-- --changed` supported)                                                                |
| Obsidian link graph        | `python .agents/scripts/obsidian_graph.py <info\|list\|search> [args]`                                        |
| Env parity check           | `npm run check:env-parity`                                                                                    |
| Regenerate debt ledger     | `python scripts/maintenance/debt_scanner.py --output docs/DEBT_LEDGER.md --json-output docs/debt_ledger.json` |
| Extract reusable skill     | `python scripts/maintenance/skillify.py`                                                                      |
| Accessibility/UX/Mobile QA | `python .agents/scripts/qa/accessibility_checker.py <path>` / `ux_audit.py <path>` / `mobile_audit.py <path>` |
| Self-hosted GitHub runner  | `bash scripts/deploy/install-github-runner.sh --repo owner/repo --name prod-runner`                           |

### Pre-push quality baseline

Husky hooks enforce `lint-staged` on `pre-commit` and `@commitlint/cli` conventional commits on `commit-msg`. Before pushing:

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run wiki:lint
npm audit --audit-level=high
node scripts/awf/doctor.mjs --root .
git diff --check
```
