---
name: setup-services
description: >-
  Bootstraps GitHub repository, CI secrets, self-hosted runner, and optional
  Cloudflare Second Brain Worker via CLI (gh/wrangler) or Antigravity browser
  subagent.
---

# /setup-services — Bootstrap External Services

## Steps

### Phase 1: Detect CLI vs Browser

1. Check `gh auth status` and `npx wrangler whoami`.
2. Ask user via `ask_question` whether to use authenticated CLI tools or Antigravity's `browser` subagent (when already signed in).

### Phase 2: GitHub Repository & Secrets

- **CLI**: `gh repo create {project-name} --private --source=. --push`, `gh workflow enable`, and `gh secret set <NAME>` for secrets listed in `.github/workflows/`.
- **Browser fallback**: Use `invoke_subagent(TypeName="browser", ...)` (or `/browser`) to navigate to GitHub repo creation / Settings → Secrets → Actions. Never read or echo secret values in chat.

### Phase 3: Optional Self-Hosted Runner & Second Brain Worker

- **Self-hosted runner**: Guide user to run `scripts/deploy/install-github-runner.sh` with registration token.
- **Second Brain Worker** (optional): Deploy from `second-brain/` via `npx wrangler deploy`, create D1 database, bind `AUTH_TOKEN` and `AI_API_KEY`.

### Phase 4: Verify & Remember

1. Verify CI run via `gh run watch` and update `.planning/STATE.md`.
2. Save infrastructure setup notes to `second-brain` or `local_brain.py`.
