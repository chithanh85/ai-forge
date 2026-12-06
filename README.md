# AWF Enterprise Template v5.0 (Antigravity-Native)

> 🇬🇧 [Read English README](README.en.md)

**AWF Enterprise Template v5.0** (`awf-enterprise-template`, `package.json` `5.0.0`) là bộ khung quy trình kỹ thuật chuẩn hóa, xây dựng thuần bản địa (**Antigravity-Native**) cho toàn bộ hệ sinh thái **Google Antigravity**: `Antigravity App`, `Antigravity CLI (agy)`, `Antigravity IDE & Extensions`, và `Antigravity Python SDK (google-antigravity)`.

Repository cung cấp một canonical policy duy nhất ([.awf/policy/core.md](.awf/policy/core.md)), manifest cục bộ theo dự án ([.awf/manifest.json](.awf/manifest.json)), toàn bộ hệ thống tùy biến `.agents/` (49 Agent Skills, 22 Custom Subagents, 3 Rules có YAML trigger, Lifecycle Hooks, MCP Config, Discovery Manifests), pipeline AI CI/CD trên GitHub Actions, và các cổng kiểm chứng có bằng chứng thực thi.

> **Ranh giới thiết kế trung thực:** AWF **không phải** model router, không hứa hẹn giao phần mềm tự hành không cần con người giám sát, và không bao giờ tắt cơ chế sandbox, permission grants hoặc approval policy của Google Antigravity.

---

## Kiến trúc tổng quan

```mermaid
flowchart TD
    Core[".awf/policy/core.md + .awf/manifest.json (schema v2)"] --> Engine["scripts/awf/{init,sync,configure,doctor,exec}.mjs"]
    Engine -->|dong bo vung quan ly| Gemini["GEMINI.md (Plain Markdown <= 24 KB)"]
    Engine -->|reconcile opt-in MCP| McpCfg[".agents/mcp_config.json"]
    Engine -->|xac thuc 12 cong| Doctor["AWF Doctor (0-100)"]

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

Chi tiết kiến trúc từng tầng xem tại [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Điểm mới nổi bật trong v5.0

1. **Chuẩn hóa 100% Antigravity (`.agents/` + `GEMINI.md`):**
   - Loại bỏ cấu hình đa client cũ (`CLAUDE.md`, `AGENTS.md`, `.codex/`, `.claude/`, `.mcp.json`, Clawpatch, Rune) và thư mục `.agent/workflows/*.md` đã ngừng dùng.
   - Giữ đường dẫn đọc fallback `.agent/` trong [checklist.py](.agents/scripts/checklist.py), [session_manager.py](.agents/scripts/session_manager.py), [run_evals.py](.agents/evals/run_evals.py) và [optimize.mjs](scripts/maintenance/optimize.mjs) để tương thích các dự án nâng cấp từ v4.x.
2. **49 Agent Skills + Python Dynamic Workflows (`run_workflow`):**
   - Tất cả quy trình điều phối (`/brainstorm`, `/ba-pipeline`, `/awf-plan`, `/review-plan`, `/design`, `/code`, `/debug`, `/test`, `/audit`, `/optimize`, `/deploy`, `/fix-issues`, `/setup-services`, `/setup-teleport`) được chuẩn hóa thành Agent Skills 1 cấp dưới `.agents/skills/<name>/SKILL.md` (body `<= 24 KB`, `description <= 1024` ký tự).
   - Bổ sung script điều phối đa agent bằng Python (`run_workflow`): [parallel_review.py](.agents/skills/review-plan/workflows/parallel_review.py) và [security_fanout.py](.agents/skills/audit/workflows/security_fanout.py).
3. **22 Custom Subagents chuẩn hóa Toolset Antigravity:**
   - Gồm 6 agent chỉ đọc/lập kế hoạch (`architecture-reviewer`, `experience-reviewer`, `explorer-agent`, `product-manager`, `product-owner`, `project-planner`) và 16 chuyên gia thực thi sandbox (`commandExecutionPolicy: sandbox`).
   - Toàn bộ subagent chỉ sử dụng 7 tool chuẩn Antigravity: `read_file`, `edit_file`, `write_file`, `run_command`, `manage_task`, `search_web`, `send_message`.
4. **Rules, Lifecycle Hooks, MCP Config & Discovery Manifests:**
   - `GEMINI.md` luôn sạch BOM và YAML frontmatter; 3 rule modular dưới `.agents/rules/` dùng đúng schema `trigger` (`always_on` cho [rationalization-prevention.md](.agents/rules/rationalization-prevention.md) & [awf-routing-and-gates.md](.agents/rules/awf-routing-and-gates.md); `model_decision` cho [antigravity-capabilities.md](.agents/rules/antigravity-capabilities.md)).
   - `.agents/hooks.json` kích hoạt `awf-session-context` (`SessionStart` tiêm tóm tắt `.planning/STATE.md`) cùng 2 hook opt-in (`awf-git-force-guard`, `awf-stop-checklist`), đường dẫn lệnh phân giải tương đối từ `.agents/`.
   - `.agents/mcp_config.json` mặc định rỗng (`{"mcpServers": {}}`), được [configure.mjs](scripts/awf/configure.mjs) đồng bộ khi bật/tắt `integrations.gitnexus` (`gitnexus@1.6.10`, cấm `@latest` và legacy `sseUrl`/`httpUrl`).
5. **CI Auto-Fix bằng Antigravity CLI (`agy`) & Bảo mật Fork:**
   - [auto-fix-issue.mjs](scripts/ci/auto-fix-issue.mjs) dùng `agy -p --output-format json --print-timeout 5m --sandbox` kết hợp kiểm tra path traversal và XML delimiters.
   - [ai-pr-review.yml](.github/workflows/ai-pr-review.yml) chạy trên `pull_request_target` nhưng checkout base SHA, chặn PR từ fork và kiểm tra actor whitelist.
6. **Áp dụng Google Antigravity Native `Orchestrator` Mode:**
   - Hỗ trợ trực tiếp chế độ **Orchestrator** hai model (`Planner ↔ Executor` trong một conversation qua `exit_plan_mode` / `enter_plan_mode`, chu kỳ `[plan review]` và danh sách `Re-plan if:`) được ghi vào [.awf/policy/core.md](.awf/policy/core.md), [GEMINI.md](GEMINI.md), [.agents/rules/antigravity-capabilities.md](.agents/rules/antigravity-capabilities.md), `/awf-plan` và `/code`.
   - Tách biệt rõ **Native `Orchestrator` Mode** (chọn tại `Settings > Models > Orchestrator Settings` trong App hoặc `/model` / `agy --model "Orchestrator (...)"` trong CLI) khỏi custom subagent điều phối đa domain [.agents/agents/orchestrator.md](.agents/agents/orchestrator.md) (`subagent: true`, `mainAgent: false`).

---

## Cấu trúc thư mục thực tế

```text
.
├── .awf/
│   ├── README.md                       Mô tả ranh giới thư mục .awf/
│   ├── manifest.json                   Cấu hình AWF schema v2 (platform, toolchain, integrations)
│   └── policy/core.md                  Canonical operating policy (v5.0 Antigravity-Native)
├── .agents/
│   ├── agents/                         22 Custom Subagents (.md + YAML frontmatter)
│   ├── skills/                         49 Agent Skills (<name>/SKILL.md, references/, scripts/, workflows/)
│   ├── rules/                          3 Modular Rules (always_on / model_decision)
│   ├── hooks.json                      Lifecycle hooks (SessionStart enabled; PreToolUse & Stop opt-in)
│   ├── mcp_config.json                 Cấu hình MCP dự án (pinned version; mặc định rỗng)
│   ├── skills.json / rules.json / agents.json / plugins.json
│   ├── schemas/artifacts/              5 JSON Schema cho artifact gate
│   ├── scripts/                        checklist.py, verify_all.py, wiki_lint.py, plan_hydrate.py,
│   │                                   session_manager.py, worktree_runner.py, obsidian_graph.py,
│   │                                   hooks/*.mjs (3 scripts), qa/*.py (3 scripts)
│   ├── evals/                          dataset.json, graders.py, run_evals.py (AI Eval Suite)
│   ├── artifacts/                      Runtime evidence của task (gitignored trừ README.md)
│   └── examples/daily-pr-triage.sidecar.json  Mẫu Scheduled Automation (--reuse-conversation)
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
├── second-brain/README.md              Ranh giới tích hợp Second Brain MCP + local_brain.py fallback
├── tests/                              13 bộ test Vitest (78 test cases)
├── Dockerfile & docker-compose.yml     Mẫu container sản xuất & PostgreSQL 16 local
├── GEMINI.md                           Root rule Antigravity (vùng managed tự động bởi sync.mjs)
├── SECURITY.md                         Chính sách bảo mật & trust boundaries
├── package.json                        Scripts chuẩn & devDependencies (ESLint 9, TS 5.4, Vitest 3)
├── setup-enterprise.ps1                Bootstrap cho Windows PowerShell
└── setup-enterprise.sh                 Bootstrap cho Linux / macOS / WSL
```

---

## Bắt đầu nhanh

Yêu cầu hệ thống: **Node.js 18+**, **Python 3.10+**, **Git**, và package manager tương ứng của dự án (`npm`, `pnpm`, `yarn`, hoặc `bun`).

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

Các tùy chọn phổ biến: `-SkipGit` / `--skip-git`, `-SkipDeps` / `--skip-deps`, `-EnableBrain` / `--enable-brain`, `-EnableGitNexus` / `--enable-gitnexus`, `-EnableCodebaseMemory` / `--enable-codebase-memory`, `-NonInteractive` / `--non-interactive`.

Áp dụng vào repository sẵn có không cần launcher:

```bash
node scripts/awf/init.mjs --project-name my-project --root .
node scripts/awf/doctor.mjs --root .
```

Chi tiết từng bước cấu hình sau bootstrap xem tại [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md).

---

## Hệ thống lệnh điều khiển

### AWF Engine (`scripts/awf/*.mjs`)

| Lệnh                                                                                 | Chức năng                                                                                                  |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `node scripts/awf/init.mjs --project-name <name> --root .`                           | Phát hiện package manager, hydrate `package.json` / `.planning/*`, sinh `.awf/manifest.json` & `GEMINI.md` |
| `node scripts/awf/sync.mjs --root .`                                                 | Đồng bộ vùng `awf:managed` trong `GEMINI.md` từ `.awf/manifest.json` (giữ note ngoài markers)              |
| `node scripts/awf/doctor.mjs --root .`                                               | Chạy 12 cổng kiểm tra cấu hình, trả điểm `0–100` (exit 1 nếu có `FAIL`)                                    |
| `node scripts/awf/configure.mjs --root . --integration K=V`                          | Bật/tắt `second_brain`, `gitnexus`, `teleport`, `codebase_memory` và đồng bộ `mcp_config.json`             |
| `node scripts/awf/exec.mjs <install\|lint\|typecheck\|test\|build\|format> --root .` | Chạy lệnh chất lượng phân giải từ `.awf/manifest.json`                                                     |

### npm scripts trong source repository

```bash
npm ci                    # Cài devDependencies
npm run format:check      # Kiểm tra định dạng Prettier
npm run lint              # Kiểm tra ESLint 9
npm run typecheck         # Kiểm tra TypeScript strict (tsc --noEmit)
npm test                  # Chạy 13 test files (78 tests) qua Vitest
npm run wiki:lint         # Kiểm tra toàn bộ link trong docs/wiki-index.md & docs/wiki/
npm run check:env-parity  # Đối chiếu khóa biến môi trường trong envs/*.example
node scripts/awf/doctor.mjs --root .
```

> **Lưu ý về script `build`:** Vì repository này là framework/template, script `build` cố ý đặt placeholder (`echo 'Configure your build here'`). `doctor.mjs` báo mục này là **WARN**; không bao giờ dùng placeholder build làm bằng chứng ứng dụng đã build.

---

## Danh mục 49 Agent Skills & 22 Custom Subagents

### 14 Workflow Skills phối hợp cùng Native Antigravity

| Nhóm công việc     | AWF Skill (`.agents/skills/`)                                      | Tính năng Native Antigravity tương ứng                                               |
| ------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Ý tưởng & BA       | `/brainstorm`, `/ba-pipeline`                                      | `/grill-me`, `ask_question`                                                          |
| Kế hoạch           | `/awf-plan` (tách pha + 5-part contract)                           | **Orchestrator** (Planner ↔ Executor), `/plan` (Plan Mode), `/grill-me`              |
| Review & Kiến trúc | `/review-plan` (`parallel_review.py`), `/design`                   | `run_workflow`, `generative_ui`                                                      |
| Lập trình          | `/code` (TDD + Self-Healing + `enter_plan_mode` + 5-Artifact Gate) | `Orchestrator`, `invoke_subagent` (`Workspace: branch/share`), `/swarm`, `/teamwork` |
| Debug & Tối ưu     | `/debug` (4 pha MRE), `/optimize` (`optimize.mjs` Git ratchet)     | `/boost` (deep reasoning), `/btw`, `/compact`                                        |
| Kiểm thử & Bảo mật | `/test`, `/audit` (`security_fanout.py`), `/vbs-scan-security`     | `/browser` (`browser` subagent), `.agents/hooks.json`                                |
| Vận hành & CI      | `/deploy`, `/fix-issues`, `/setup-services`, `/setup-teleport`     | `/automation` (`sidecar.json`), `/schedule`, `/plugin`, `/learn`                     |

### 35 Domain & Engineering Skills bổ trợ

- **BA, Product & Quy trình:** `ba-zone-user-story-ac-writer`, `use-case-writer`, `plan-writing`, `behavioral-modes`, `parallel-agents`, `auto-memory`, `obsidian-knowledge`, `documentation-templates`
- **Architecture, API, DB & Ngôn ngữ:** `system-design`, `api-patterns`, `database-design`, `clean-code`, `nodejs-best-practices`, `python-patterns`, `rust-pro`, `mcp-builder`, `i18n-localization`, `game-development`
- **Testing, Debug & Performance:** `tdd-workflow`, `testing-patterns`, `webapp-testing`, `advanced-debugging-tactics`, `performance-profiling`, `code-review-checklist`
- **Security & Red Team:** `vbs-scan-security`, `vulnerability-scanner`, `red-team-tactics`
- **Infra, OS, Browser & SEO:** `deployment-procedures`, `server-management`, `powershell-windows`, `bash-linux`, `browser-ops`, `teleport-bridge`, `seo-fundamentals`, `geo-fundamentals`

### 22 Custom Subagents (`.agents/agents/`)

- **6 Read-Only Scouts & Reviewers** (`read_file`, `run_command`, `manage_task`, `search_web`, `send_message`): `explorer-agent`, `project-planner`, `product-manager`, `product-owner`, `architecture-reviewer`, `experience-reviewer`.
- **16 Sandboxed Specialist Writers** (+ `edit_file`, `write_file`, `commandExecutionPolicy: sandbox`): `orchestrator`, `backend-specialist`, `frontend-specialist`, `database-architect`, `mobile-developer`, `game-developer`, `test-engineer`, `qa-automation-engineer`, `debugger`, `code-archaeologist`, `performance-optimizer`, `security-auditor`, `penetration-tester`, `devops-engineer`, `documentation-writer`, `seo-specialist`.

---

## Kiểm chứng chất lượng & Artifact Gate

Với các tác vụ không tầm thường (`/awf-plan`, `/code`, `/debug`), 5 file JSON phải tồn tại và hợp lệ dưới `.agents/artifacts/<run-id>/`:

```text
context-snippets.json       risk-gate.json            verification.json
review-decision.json        adversarial-validation.json
```

```bash
python .agents/scripts/checklist.py . --core   # Bootstrap/core (5 cổng: Lint, TypeCheck, Tests, Env Parity, Wiki Lint)
python .agents/scripts/checklist.py .          # Đầy đủ (6 cổng, cộng thêm Artifact Gate)
python .agents/scripts/verify_all.py           # Checklist + AI Agent Eval Suite (3 test cases)
```

---

## Hệ thống tài liệu

Bắt đầu từ [docs/README.md](docs/README.md):

- [Architecture Specification](docs/ARCHITECTURE.md) — Kiến trúc chi tiết 6 tầng, lược đồ Mermaid, hợp đồng schema & CI/CD
- [Getting Started](docs/GETTING_STARTED.md) — Hướng dẫn cài đặt mới, flags, tùy biến sau bootstrap
- [Operations Manual](docs/OPERATIONS.md) — Sổ tay vận hành CLI, Doctor, Checklist, Plan Hydration, Hooks, Worktree, Ratchet
- [Integrations](docs/INTEGRATIONS.md) — MCP, MCP Apps, GitNexus, Second Brain, Browser, Automations, Teleport, `agy` CI
- [Feature Intake](docs/FEATURE_INTAKE.md) — Phân loại rủi ro Tiny / Normal / High-Risk
- [Test Matrix](docs/TEST_MATRIX.md) — Bảng truy vết hành vi → file test chứng minh
- [Antigravity Guide](docs/wiki/antigravity.md) — Sổ tay chuyên sâu 4 surfaces, 49 skills, 22 subagents & hooks
- [Knowledge Index](docs/wiki-index.md) — Mục lục wiki & các trang quy ước
- [Security Policy](SECURITY.md) — Trust boundaries, CI fork guard, secrets & chính sách báo lỗ hổng

> Các thư mục `docs/plans/completed/` và `docs/wiki/lessons/` là **tư liệu lịch sử (historical evidence)**, không dùng làm đặc tả vận hành hiện hành.
