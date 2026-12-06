---
name: browser-ops
description: >-
  Automates external services (GitHub, Cloudflare, Vercel) via CLI first and
  Antigravity's native browser subagent (/browser) as fallback, plus Playwright
  or CloakBrowser for scraping bot-protected sites.
---

# Browser Ops — Antigravity Browser & External Service Automation

## Decision Matrix: CLI vs Antigravity `browser` Subagent

Prefer authenticated CLIs (`gh`, `wrangler`) first. When CLI tokens are absent or a dashboard UI is required, delegate to Antigravity's native `browser` subagent (`invoke_subagent(TypeName="browser", ...)` or `/browser`):

- **Antigravity App (personal accounts)**: Uses the built-in browser (supports parallel browser subagents, muted agent tabs, per-site cookie management, and HTTP localhost development servers).
- **Antigravity CLI / IDE / Enterprise**: Connects to Chrome via `/browser` or configured `chrome-devtools-mcp` / `playwright` MCP servers.

| Task                               | CLI (Preferred)                                        | Antigravity `browser` Subagent Fallback                   |
| ---------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| Create GitHub repo / PR / secrets  | `gh repo create`, `gh pr create`, `gh secret set`      | Navigate to `github.com/new` or Repo → Settings → Secrets |
| Branch protection / runners        | `gh api ...`                                           | Settings → Branches / Actions → Runners                   |
| Cloudflare Worker & D1             | `npx wrangler deploy`, `npx wrangler d1 create`        | `dash.cloudflare.com` → Workers & Pages / D1              |
| Bot-protected scraping (non-login) | Playwright / CloakBrowser (`pip install cloakbrowser`) | Never use `browser` subagent to bypass CAPTCHAs           |

## Security & Browser Safety Rules

1. **Never bypass CAPTCHAs or anti-bot gates**: If a page presents a CAPTCHA / Turnstile / "verify you are human" challenge, stop and let the user handle it directly.
2. **Never read or echo secrets**: Navigate to secret configuration pages and instruct the user to paste tokens/keys directly.
3. **Verify user login first**: Confirm the user is logged into external dashboards before automating actions.
4. **Check allowlist**: Antigravity enforces browser domain allowlists/denylists configured in App/IDE Settings.

## Cross-References

- `@[skills/setup-services]` — Full GitHub & Cloudflare bootstrap
- `@[skills/webapp-testing]` — Local web app E2E testing
- `@[skills/deployment-procedures]` — Release and CI/CD pipelines
