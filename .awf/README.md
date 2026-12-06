# `.awf/` — Canonical AWF Configuration

This directory stores the project-local AWF v5.0 contract for Google Antigravity.

## Files

- `manifest.json` — schema v2 project identity, `platform` metadata (`antigravity` + `.agents`), detected toolchain commands, and optional integration flags (`gitnexus`, `second_brain`, `teleport`, `codebase_memory`).
- `policy/core.md` — canonical Antigravity operating policy.

## Ownership

`.awf/policy/core.md` is the canonical framework policy referenced by `GEMINI.md` and `.agents/rules/*.md`.

`.awf/manifest.json` is generated and updated by the repo-local AWF engine (`scripts/awf/`). Review changes like any other configuration file.

## Related commands

```bash
node scripts/awf/init.mjs --project-name <name> --root .
node scripts/awf/sync.mjs --root .
node scripts/awf/doctor.mjs --root .
node scripts/awf/configure.mjs --root . --integration <name>=true
node scripts/awf/exec.mjs test --root .
```

## Boundaries

- AWF core defines capabilities and workflow contracts, not concrete vendor model IDs.
- `GEMINI.md` preserves user-authored content outside AWF managed markers.
- Optional integrations must degrade gracefully when unavailable.
- Runtime task evidence belongs under `.agents/artifacts/`, not `.awf/`.
- Secrets do not belong in this directory.
