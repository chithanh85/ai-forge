# Getting Started with AWF v5.0

This guide walks through creating a new repository from `awf-enterprise-template` or adopting AWF v5.0 inside an existing codebase for **Google Antigravity**.

## Prerequisites

- **Node.js 18+** (`package.json` uses ESM scripts and Vitest 3 / ESLint 9 / TypeScript 5.4)
- **Python 3.10+** (required for `checklist.py`, `verify_all.py`, `plan_hydrate.py`, `session_manager.py`, `wiki_lint.py`, and maintenance scripts)
- **Git**
- **Package manager** matching your target repository (`npm`, `pnpm`, `yarn`, or `bun`)
- **Google Antigravity** (`Antigravity App`, `agy` CLI, IDE extension, or `google-antigravity` Python SDK)

Launcher Python resolution: `setup-enterprise.ps1` checks `python`, then `py -3`; `setup-enterprise.sh` checks `python3`, then `python`.

---

## Option A — Bootstrap a new project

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

### What the launcher executes

1. Anchors working directory to the script directory (`$PSScriptRoot` / `$SCRIPT_DIR`).
2. Runs `node scripts/awf/init.mjs --project-name <name> --root .`:
   - Detects the package manager (`pnpm`, `yarn`, `bun`, `npm`, or `package.json#packageManager`).
   - Hydrates `package.json#name` and `.planning/PROJECT.md`.
   - Resets `.planning/STATE.md` cleanly so template history never leaks into your project.
   - Writes `.awf/manifest.json` (`schema_version: 2`, `platform.target: "antigravity"`).
   - Syncs the managed block in `GEMINI.md` via `sync.mjs`.
3. Copies missing env/credential templates (`envs/.env*.example` -> `.env*`; `credentials/*.example.*` -> local ignored files).
4. Configures optional integrations via `scripts/awf/configure.mjs` (runs pinned `npx -y gitnexus@1.6.10 analyze --skip-embeddings` if `-EnableGitNexus` / `--enable-gitnexus` is passed, and reconciles `.agents/mcp_config.json` without generating non-Antigravity client files).
5. Runs `node scripts/awf/exec.mjs install --root .` unless `-SkipDeps` / `--skip-deps` is set.
6. Verifies bootstrap health with `python .agents/scripts/checklist.py . --core`.
7. Initializes a clean Git repository and creates an initial commit if `.git` does not yet exist (unless `-SkipGit` / `--skip-git` is set).

### Supported flags

| PowerShell flag         | Bash flag                  | Effect                                                                     |
| ----------------------- | -------------------------- | -------------------------------------------------------------------------- |
| `-ProjectName <name>`   | `--project-name <name>`    | Sets sanitized project identity                                            |
| `-SkipGit`              | `--skip-git`               | Skips `git init` and initial commit                                        |
| `-SkipDeps`             | `--skip-deps`              | Skips package dependency installation                                      |
| `-EnableBrain`          | `--enable-brain`           | Records `integrations.second_brain=true`                                   |
| `-EnableGitNexus`       | `--enable-gitnexus`        | Indexes repo + sets `gitnexus=true` + adds `.agents/mcp_config.json` entry |
| `-EnableCodebaseMemory` | `--enable-codebase-memory` | Records capability flag without executing unpinned installers              |
| `-NonInteractive`       | `--non-interactive`        | Requires `-ProjectName` / `--project-name`, skips prompts                  |

---

## Option B — Initialize an existing repository

When integrating into an existing codebase containing `.awf/` and `.agents/`:

```bash
node scripts/awf/init.mjs --project-name my-existing-app --root .
node scripts/awf/doctor.mjs --root .
python .agents/scripts/checklist.py . --core
```

`init.mjs` preserves your lockfile-detected package manager and custom `GEMINI.md` notes outside `<!-- awf:managed:start -->` .. `<!-- awf:managed:end -->`.

---

## Post-bootstrap customization checklist

1. **`.planning/PROJECT.md`**: Fill in description, tech stack, and owner.
2. **`package.json`**: Replace the placeholder `dev` and `build` scripts (`echo 'Configure your ...'`) with your application's real dev server and build command (until `build` is replaced, `doctor.mjs` reports `WARN build`).
3. **`.env`, `.env.local`, `.env.test`**: Populate database, auth, and runtime secrets (all gitignored). Run `npm run check:env-parity` after changing `envs/*.example`.
4. **`Dockerfile` & `docker-compose.yml`**: Align Node version, entrypoint (`dist/index.js`), and services (PostgreSQL 16 example) to your application.
5. **Diagnostics**: Run:

```bash
node scripts/awf/doctor.mjs --root .
python .agents/scripts/checklist.py . --core
```

---

## First session in Google Antigravity

- **Antigravity App / IDE:** Open the workspace folder; Antigravity automatically discovers `GEMINI.md`, `.agents/rules/*.md`, `.agents/skills/*/SKILL.md`, `.agents/agents/*.md`, `.agents/hooks.json`, and `.agents/mcp_config.json`. Select **Orchestrator** in the model selector (or configure Planner/Executor pairings in **Settings > Models > Orchestrator Settings**) for routine feature, bugfix, and refactor work.
- **Antigravity CLI (`agy`):** Launch interactively with `agy` and pick **Orchestrator** in `/model`, or start directly with `agy --model "Orchestrator (...)"`. Note that standalone `/effort` / `--effort` overrides do not apply while `Orchestrator` is selected (reasoning tiers are set inside Orchestrator Settings or `/model`).
- **Plan & Execute:** Start ideas with `/brainstorm`, requirements with `/ba-pipeline`, specs with `/awf-plan` (or native `/plan` & `/grill-me`), plan review with `/review-plan`, and TDD implementation with `/code`.
- **Headless CLI:** `agy -p "<prompt>" --output-format json --sandbox` (optionally `--model`).
- **Scheduled Automations:** Adapt `.agents/examples/daily-pr-triage.sidecar.json` using `/automation`.
