---
name: deploy
description: >-
  Executes pre-deploy quality, security, env-parity, and build verification
  before tagging, releasing, and running post-deploy smoke checks.
---

# /deploy — Safe Deployment

## Steps

### Phase 1: Pre-Deploy + Recall

1. Recall past deploy issues via `second-brain` (or `python .agents/skills/auto-memory/scripts/local_brain.py recall "deploy"`).
2. Confirm target environment (`staging` or `production`) via `ask_question`.

### Phase 2: Pre-Deploy Verification Gates

All checks must pass before deploying:

```bash
node scripts/awf/exec.mjs test --root .
node scripts/awf/exec.mjs lint --root .
node scripts/awf/exec.mjs typecheck --root .
python scripts/maintenance/env_parity_check.py
node scripts/awf/exec.mjs build --root .   # Must be a real build, never a placeholder echo
python .agents/scripts/checklist.py .
```

Also run `/audit` (`vbs-scan-security`) and confirm no CRITICAL findings remain.

### Phase 3: Deploy & Post-Deploy Smoke

1. Tag release (`git tag v{version}`) and trigger CI/CD pipeline.
2. Verify `/health` endpoint and critical flows (use Antigravity `browser` subagent or `/browser` for web UI smoke checks).
3. Persist deploy result to `second-brain` and update `.planning/STATE.md`.
4. Optional AFK notification via `teleport-bridge` if `../teleport/` exists.
