---
name: audit
description: >-
  Runs security scans and code audits using vbs-scan-security,
  vulnerability-scanner, and optional run_workflow parallel security fan-out.
  Use before deploy or when auditing code for vulnerabilities.
---

# /audit — Security Scan & Code Audit

## Steps

### Phase 1: Preflight + Recall

1. Load `vbs-scan-security`, `vulnerability-scanner`, and `red-team-tactics`.
2. Recall past security audit findings from `second-brain` (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "security audit"`).

### Phase 2: Security Scan (`vbs-scan-security`)

- For small/medium scopes (`<= 20` main-language files and `<= 30` total): run `/vbs-scan-security` directly.
- For large scopes (`> 30` files): invoke Antigravity's `run_workflow` tool with [security_fanout.py](./workflows/security_fanout.py) to chunk files across parallel `security-auditor` agents and aggregate findings into `vbsec-reports/scan-<timestamp>.md`.

### Phase 3: Review Verdict & Remediation

| Verdict  | Meaning                   | Action                           |
| -------- | ------------------------- | -------------------------------- |
| **FAIL** | >= 1 CRITICAL finding     | Block `/deploy`; fix via `/code` |
| **WARN** | >= 1 HIGH finding, 0 CRIT | Strongly recommend fixing first  |
| **PASS** | 0 CRITICAL, 0 HIGH        | Safe to proceed to `/deploy`     |

### Phase 4: Persist Findings & Next Steps

1. Persist verdict and findings summary to `second-brain` or `local_brain.py`.
2. Update `.planning/STATE.md`.
3. Optional AFK notification via `teleport-bridge` if `../teleport/` exists.
