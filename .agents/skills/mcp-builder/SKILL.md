---
name: mcp-builder
description: >-
  Guides building and configuring Model Context Protocol (MCP) servers and
  interactive MCP Apps for Antigravity (.agents/mcp_config.json, Streamable
  HTTP, ui:// HTML resources, and plugin packaging).
---

# MCP Builder — Antigravity MCP & MCP Apps

## 1. Antigravity MCP Configuration (`.agents/mcp_config.json`)

Antigravity reads workspace MCP servers from `.agents/mcp_config.json` (and global servers from `~/.gemini/config/mcp_config.json` or plugins' `mcp_config.json`).

### Supported Transports

1. **Stdio (Local)**: Uses `command`, `args`, `env`, `cwd`. Always pin executable versions (avoid runtime `@latest`).
2. **Streamable HTTP (Remote)**: Uses `serverUrl` (or `url`) and `headers`. Legacy HTTP+SSE (`sseUrl`, `httpUrl`) is **not supported** — wrap legacy SSE servers with a stdio bridge only when necessary.

### Per-Server & Per-Tool Options

- `timeoutSeconds`: default `180`s per call / `300`s connect (`-1` disables limits).
- `enabledTools` / `disabledTools`: allowlist or denylist exposed tools.
- `tools.<toolName>.eager` (`boolean`): register upfront instead of lazy-loading.
- `tools.<toolName>.background` (`"always" | "off"`): run long calls asynchronously.
- `authProviderType` / `oauth`: Google ADC (`"google_credentials"`) or OAuth 2.0.

```json
{
  "mcpServers": {
    "gitnexus": {
      "command": "npx",
      "args": ["-y", "gitnexus@1.6.10", "mcp"]
    }
  }
}
```

## 2. Building Interactive MCP Apps (`ui://`)

Antigravity App renders interactive MCP tool UIs inline, in the side pane (`aux_pane`), or full-page from the sidebar (`global`) per SEP-1865:

- Serve one self-contained HTML document as a `ui://` resource with MIME `text/html;profile=mcp-app` (`<= 10 MiB`; default CSP blocks external scripts).
- Attach `_meta.ui.resourceUri` (and optional `com.google.antigravity/ui.entrypoints`) on the MCP tool; mark server-only callbacks with `visibility: ["app"]`.
- Use `@modelcontextprotocol/ext-apps` (`App`, `applyDocumentTheme`, `applyHostStyleVariables`) and handle `onhostcontextchanged` for live light/dark theme syncing.
- Antigravity does not send `ui/resource-teardown` and iframes use ephemeral origins (no durable `localStorage`), so persist state eagerly via `app.callServerTool()`.

## 3. Tool Design & Security Checklist

- [ ] Action-oriented tool names with strict input schemas and human-readable descriptions.
- [ ] Return both `content` (text for the model) and `structuredContent` (for MCP App UI); never leak secrets in `content`.
- [ ] Validate all inputs, sanitize file paths/URLs, and keep secrets in env vars or plugin `variables`.
- [ ] Pin package versions in `.agents/mcp_config.json` and plugin manifests (`~/.gemini/config/plugins/<name>/`).
