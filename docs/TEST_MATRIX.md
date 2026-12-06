# Test Matrix

This matrix maps executable proof in `tests/` to every AWF v5.0 framework contract. Extend the project table at the bottom after bootstrapping an application.

Do not mark a behavior `implemented` merely because code exists; point to an automated check that exercises and proves it.

## Status values

| Status        | Meaning                                          |
| ------------- | ------------------------------------------------ |
| `planned`     | Desired behavior accepted, proof not implemented |
| `in_progress` | Implementation/proof is being built              |
| `implemented` | Behavior exists and proof passes                 |
| `changed`     | Contract changed and evidence needs review       |
| `retired`     | No longer part of the contract                   |

## AWF v5.0 Antigravity-Native framework matrix (13 suites, 78 tests)

| Behavior                                                                                                                                                                           | Proof File                                 | Tests | Status        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----- | ------------- |
| Antigravity `.agents/` rules, 22 subagents, 49 skills, hook JSON stdin/stdout contracts, Doctor validation (including missing hook scripts)                                        | `tests/antigravity-customizations.test.ts` | 6     | `implemented` |
| Native `init.mjs` hydrates schema v2 manifest, `GEMINI.md`, resets state, detects `pnpm`/`packageManager`, reconciles `mcp_config.json` via `configure.mjs`, anchors setup scripts | `tests/native-bootstrap.test.ts`           | 4     | `implemented` |
| Rationalization-prevention rule has `always_on` frontmatter and is loaded across core skills                                                                                       | `tests/rationalization-table.test.ts`      | 3     | `implemented` |
| Artifact gate validates 5 JSON schemas, fails on missing/invalid/blocking/secret artifacts, supports `--core`, preserves `.agent/` fallback                                        | `tests/artifact-gate.test.ts`              | 8     | `implemented` |
| Plan hydration (`plan_hydrate.py`) lists plans, tracks active phase, and preserves path containment                                                                                | `tests/plan-hydration.test.ts`             | 4     | `implemented` |
| Plan review gate (`checklist.py` `review-decision.json`) blocks low-score or blocking reviewer outcomes                                                                            | `tests/plan-review-gate.test.ts`           | 3     | `implemented` |
| Session checkpoint CLI (`session_manager.py`) persists structured checkpoints under `.agents/checkpoints/`                                                                         | `tests/session-checkpoint.test.ts`         | 6     | `implemented` |
| Git worktree runner (`worktree_runner.py`) isolates writes inside `.tmp/worktrees/` and preserves exit codes                                                                       | `tests/worktree-runner.test.ts`            | 6     | `implemented` |
| Wiki lint (`wiki_lint.py`) validates strict & `--changed` link integrity                                                                                                           | `tests/wiki-lint.test.ts`                  | 4     | `implemented` |
| Optimizer ratchet (`optimize.mjs`) handles `init` / improve / regress / dirty working tree / revert while preserving `.agents/`                                                    | `tests/optimize.test.ts`                   | 5     | `implemented` |
| CI review parser (`review-parser.mjs`) enforces strict review JSON, issue parsing, path validation, XML escaping & actor whitelist                                                 | `tests/ci/review-parser.test.mjs`          | 27    | `implemented` |
| Technical debt scanner (`debt_scanner.py`) parses markers and respects owner/strict rules                                                                                          | `tests/debt-scanner.test.ts`               | 1     | `implemented` |
| Baseline Vitest sanity harness                                                                                                                                                     | `tests/dummy.test.ts`                      | 1     | `implemented` |

## Project extension table

Append project-specific feature rows below this line after bootstrapping an application.

| Story / feature | Contract                              | Unit | Integration | E2E | Platform          | Status    | Evidence / run-id    |
| --------------- | ------------------------------------- | ---- | ----------- | --- | ----------------- | --------- | -------------------- |
| _example_       | _Given/When/Then or concise behavior_ | —    | —           | —   | _api/web/cli/..._ | `planned` | _artifact/test path_ |

Legend: ✅ proof exists and passes; ❌ proof exists and fails; — not applicable / not yet implemented.
