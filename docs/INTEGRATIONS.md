# Optional Integrations (Antigravity Ecosystem)

AWF v5.0 strictly separates **core correctness** from **optional capabilities**. Every workflow in `.agents/` must remain functional when optional MCP servers or external bridges are absent.

## Integration lifecycle contract

```text
detect -> explicitly enable -> configure -> verify -> use -> degrade gracefully
```

Shared AWF rules and skills never assume a particular developer account, remote server, sibling directory, or vendor model ID is present.

---

## 1. Workspace MCP Servers & MCP Apps (`.agents/mcp_config.json`)

Antigravity merges workspace servers from `.agents/mcp_config.json` with personal user servers in `~/.gemini/config/mcp_config.json` and enabled plugins:

- **Default template state:** `.agents/mcp_config.json` ships empty (`{"mcpServers": {}}`) to match `.awf/manifest.json` defaults (`integrations.gitnexus: false`).
- **Stdio transport:** Define `"command"`, `"args"`, `"env"`, and optional `"cwd"`. Always pin package versions (e.g., `gitnexus@1.6.10`); `doctor.mjs` rejects `@latest`.
- **Streamable HTTP transport:** Use `"url"` or `"serverUrl"` with optional `"headers"`. `doctor.mjs` rejects deprecated `sseUrl` and `httpUrl` fields.
- **MCP Apps (`ui://`):** Custom MCP servers built via `.agents/skills/mcp-builder/` can return interactive HTML resources (`text/html;profile=mcp-app`) inline, in `aux_pane`, or `global` using `@modelcontextprotocol/ext-apps`.

---

## 2. GitNexus (`integrations.gitnexus`)

Purpose: symbol-level call graphs, execution flows, and blast-radius analysis (`context`, `impact`, `detect_changes`, `query`).

- **Enable / disable:** Running `setup-enterprise` with `-EnableGitNexus` / `--enable-gitnexus` executes `npx -y gitnexus@1.6.10 analyze --index-only` and enables the integration cleanly without running multi-client `gitnexus setup`. Or run:
  ```bash
  node scripts/awf/configure.mjs --root . --integration gitnexus=true
  ```
- **Automatic reconciliation:** `configure.mjs` adds `gitnexus@1.6.10` (`npx -y gitnexus@1.6.10 mcp`) to `.agents/mcp_config.json` when `gitnexus=true` and removes it when `gitnexus=false`.
- **Fallback:** When disabled or unavailable, AWF uses native repository search, direct test execution, and Git diff history.

---

## 3. Second Brain (`integrations.second_brain`)

Purpose: optional cross-session durable memory (`recall`, `remember`, `append`, `link`).

- See [second-brain/README.md](../second-brain/README.md) for deployment/configuration boundaries.
- Enable flag: `node scripts/awf/configure.mjs --root . --integration second_brain=true`.
- **Local fallback:** When the MCP server is unavailable, use `.agents/skills/auto-memory/scripts/local_brain.py` (`remember`, `recall`, `recent`, `stats`) backed by `docs/wiki/lessons/`.

---

## 4. Browser Automation & Visual Telemetry

- **Native `browser` subagent (`/browser`):** Primary tool in Antigravity for interactive web verification, UI walkthroughs, and setup fallback (`/setup-services`).
- **`chrome-devtools-mcp` / `playwright` MCP:** Optional MCP servers when automated DOM snapshots, Lighthouse/trace audits, console messages, or network inspection are needed.

---

## 5. Scheduled Automations (`sidecar.json` & `/schedule`)

- **Recurring desktop schedules (`/automation`):** Stored by Antigravity App under `~/.gemini/config/sidecars/<id>/sidecar.json` (`"builtin": "schedule"`), supporting `--reuse-conversation` and scoped `agent_permissions.access_grants`.
- Adapt [.agents/examples/daily-pr-triage.sidecar.json](../.agents/examples/daily-pr-triage.sidecar.json) as a starting template.
- **In-session timers/crons (`/schedule`):** Use Antigravity's native `schedule` tool instead of shell `sleep` polling.

---

## 6. Headless Antigravity CLI CI (`agy`) & Self-Hosted Runner

- [auto-fix-issue.mjs](../scripts/ci/auto-fix-issue.mjs) invokes headless Antigravity CI via:
  ```bash
  agy -p "<prompt>" --output-format json --print-timeout 5m --sandbox
  ```
  Set the GitHub Actions repository variable `LLM_MODEL` to pass `--model` (including `Orchestrator` presets when supported by your runner account; standalone `--effort` is ignored in `Orchestrator` mode).
- [install-github-runner.sh](../scripts/deploy/install-github-runner.sh) provisions a Linux `self-hosted` GitHub Actions runner (`actions/runner` `v2.334.0`) for `ai-pr-review.yml` and `auto-fix-issues.yml`.

---

## 7. Codebase Memory Policy (`integrations.codebase_memory`)

Bootstrap accepts `-EnableCodebaseMemory` / `--enable-codebase-memory` to record `integrations.codebase_memory=true` in `.awf/manifest.json`, but intentionally **refuses** to run unpinned remote install scripts automatically. Inspect and pin any upstream binary yourself before integrating.

---

## 8. Local MCP Accelerator (`agy-fast`, Optional Machine Plugin)

Purpose: reduce multi-file LLM round-trips and cloud safety-review latency via batched local search (`batch_search`), symbol outlines (`quick_outline` / `read_slices`), atomic multi-file edits (`apply_edits`), concurrent checks (`run_checks`), and a compact `SessionStart` snapshot (`INK-Q/agy-fast`).

- **Recommended scope (global/personal):** Install a pinned release tag (e.g., `v0.3.4`, verifying `SHA256SUMS.txt` and `dist/` reproducibility) under `~/.gemini/config/plugins/agy-fast` rather than committing runtime binaries into `.agents/mcp_config.json` or `.agents/plugins.json`, keeping the shared template clean.
- **Safety & cache alignment:** Keep update checks in `notify` (or `off`) mode, keep single/small reads on native allowlisted `read_file`, and pair with Tiered Visual QA (`< 150k` context for `1–2` direct image inspections; delegate `>= 150k` or bulk `>= 3` image audits to a read-only subagent returning text findings).
- **Fallback:** When `agy-fast` is absent, all AWF workflows run identically using Antigravity's native `read_file`, `edit_file`, `write_file`, and `run_command`.

---

## 9. Google Antigravity Platform Surfaces

| Surface                     | Key Capabilities Used by AWF v5.0                                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Antigravity App**         | `Orchestrator` (Planner ↔ Executor), parallel workspaces, `/swarm`, `/teamwork`, Automations                                |
| **Antigravity CLI (`agy`)** | Interactive TUI (`agy`, `/model` Orchestrator picker), headless CI (`agy -p --output-format json`), `agy mcp`, `agy plugin` |
| **IDE & Extensions**        | VS Code, JetBrains, Visual Studio, Eclipse, Android Studio, Zed, Xcode integration                                          |
| **Python SDK**              | `pip install google-antigravity` (`Agent`, `LocalAgentConfig`, `CapabilitiesConfig`)                                        |
