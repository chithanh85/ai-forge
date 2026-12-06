# Security Policy and Trust Boundaries

AWF is a development workflow template that executes local scripts, manages Git branches/worktrees, installs project dependencies, and connects to optional external services and CI automation. Treat both agent sessions and CI workflows as privileged engineering automation.

## 1. Secure runtime defaults

- Shared AWF rules, skills, and subagents never disable Google Antigravity's native sandbox, permission grants, or approval policies (`--dangerously-skip-permissions` or bypass flags are forbidden and flagged as `FAIL unsafe-bypass` by `doctor.mjs`).
- Non-interactive setup (`setup-enterprise.ps1 -NonInteractive` / `setup-enterprise.sh --non-interactive`) keeps optional integrations (`gitnexus`, `second_brain`, `teleport`, `codebase_memory`) disabled unless explicitly passed.
- Executable MCP servers in `.agents/mcp_config.json` must pin exact package versions (`gitnexus@1.6.10`) and use Stdio or Streamable HTTP (`url` / `serverUrl`) — `doctor.mjs` rejects `@latest` and legacy `sseUrl`/`httpUrl`.
- Bootstrap deliberately refuses to execute unpinned remote install scripts for `codebase_memory`.
- Placeholder builds (`echo 'Configure your build here'`) are reported honestly as `WARN` and never treated as production build proof.
- High-risk work enforces `.agents/artifacts/<run-id>/risk-gate.json`, dual plan review scores (`>= 3`), and `adversarial-validation.json`.

## 2. Secrets & redaction

- Never commit API keys, model-provider tokens, private keys, database passwords, Telegram tokens, or live `.env` files.
- Real secrets belong in ignored local files: `.env`, `.env.local`, `.env.test`, `credentials/credentials.toml`, `credentials/telegram.env`, or `../teleport/.env`.
- `checklist.py` scans all five artifacts under `.agents/artifacts/<run-id>/` for secret-like keys and bearer/token patterns before passing the Artifact Gate. Use `[REDACTED]` when referencing sensitive fields in logs or evidence.

## 3. CI/CD & Auto-Fix trust boundaries

AI output and external pull requests are **untrusted input**:

- **PR Review (`.github/workflows/ai-pr-review.yml` + `scripts/ci/ai-pr-review.mjs`):**
  - Triggers via `pull_request_target` using an explicit base-SHA checkout with `persist-credentials: false`.
  - Blocks auto-fix issue creation on forked PRs (`HEAD_REPO_FORK`) and validates PR authors against `AI_PR_REVIEW_ACTOR_WHITELIST`.
  - Validates AI JSON responses through `scripts/ci/helpers/review-parser.mjs`.
- **Headless Auto-Fix (`.github/workflows/auto-fix-issues.yml` + `scripts/ci/auto-fix-issue.mjs`):**
  - Rejects invalid issue numbers and enforces path-traversal containment (`validateFilePath`) before touching files.
  - Wraps untrusted issue bodies and diffs inside escaped XML boundaries (`escapeXmlDelimiters`) so prompt data cannot break instruction framing.
  - Invokes `agy -p --output-format json --print-timeout 5m --sandbox` inside the workspace root and submits fixes for human review via PR rather than pushing directly to `main`.

## 4. Optional external integrations

Before enabling an external integration (`gitnexus`, `second_brain`, `teleport`, `codebase_memory`, or third-party MCP servers):

1. Inspect the exact executable, repository, or HTTP endpoint.
2. Pin versions and prefer least-privileged, read-only credentials where possible.
3. Understand what workspace data can be read or transmitted.
4. Confirm clean fallback when disabled (`configure.mjs` removes `mcpServers.gitnexus` cleanly when toggled `false`).

See [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

## 5. Production access & vulnerability disclosure

- Never grant an autonomous coding workflow broad production write/SSH access when read-only inspection or staged review suffices.
- Report security issues privately to the repository maintainers. Do not publish exploit payloads, tokens, or reproduction PoCs in public issues before a fix has been assessed.
