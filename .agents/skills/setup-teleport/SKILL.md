---
name: setup-teleport
description: >-
  Installs and verifies the optional Telegram AFK reporting bridge (../teleport/)
  for Antigravity sessions.
---

# /setup-teleport — Optional Telegram Reporting Bridge Setup

> Clones `../teleport/` as a sibling directory, configures the Telegram bot token and chat ID in ignored local `.env`, and verifies delivery.

## Steps

### Phase 1: Check Existing Installation

Check whether `../teleport/scripts/send-telegram.mjs` already exists. If so, skip to Phase 3.

### Phase 2: Clone & Configure

1. Clone sibling repo:
   ```bash
   git clone https://github.com/thith/teleport.git ../teleport/
   ```
2. Ask user for Telegram Bot Token (`@BotFather`) and Chat ID (`@userinfobot`).
3. Store credentials in `../teleport/.env` (`REPORT_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`) — never commit secrets to Git.

### Phase 3: Verify & Antigravity Settings

1. Test delivery:
   ```bash
   node ../teleport/scripts/send-telegram.mjs "Teleport setup complete! Antigravity workspace connected."
   ```
2. Remind the user about Antigravity permissions before leaving AFK:
   - Antigravity App / IDE: enable **Non-Workspace File Access** (because `../teleport/` sits outside the workspace root) or grant permission for `../teleport/scripts/*.mjs`.
   - Use `teleport-bridge` skill whenever the user says "tele me" / "gửi tele" / "ping me when done".
