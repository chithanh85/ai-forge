---
name: review-plan
description: >-
  Runs parallel architecture and experience review for a split plan before
  implementation, writing scored results to review-decision.json. Use before
  /code or when a plan review gate is required.
---

# /review-plan — Parallel Plan Review Gate

## Required Inputs

- Split plan folder: `docs/plans/active/<slug>/` (or `completed/<slug>/`)
- Active phase marker: `docs/plans/active/<slug>/current-phase.txt`
- Run artifacts directory: `.agents/artifacts/<run-id>/`
- Risk gate: `.agents/artifacts/<run-id>/risk-gate.json`

## Steps

1. Hydrate only the active phase:
   ```bash
   python .agents/scripts/plan_hydrate.py context <slug>
   ```
2. Run the rationalization check from `.agents/rules/rationalization-prevention.md` before accepting shortcuts.
3. Dispatch both reviewers in parallel — prefer Antigravity's `run_workflow` tool with [parallel_review.py](./workflows/parallel_review.py), or invoke `architecture-reviewer` and `experience-reviewer` concurrently via `invoke_subagent`:
   ```text
   run_workflow(
     ScriptPath=".agents/skills/review-plan/workflows/parallel_review.py",
     Args={"slug": "<slug>", "hydrated_context": "<context>"},
     Description="Parallel architecture and experience plan review"
   )
   ```
4. Collect each reviewer's structured result (`name`, `decision`, `score` 0–5, `findings`, `required_followups`) and write `.agents/artifacts/<run-id>/review-decision.json`:
   ```json
   {
     "schema": "awf.review-decision.v1",
     "run_id": "<run-id>",
     "reviewer": "review-plan",
     "decision": "APPROVE",
     "reviewers": [
       {
         "name": "architecture-reviewer",
         "decision": "APPROVE",
         "score": 4,
         "findings": [],
         "required_followups": []
       },
       {
         "name": "experience-reviewer",
         "decision": "APPROVE",
         "score": 4,
         "findings": [],
         "required_followups": []
       }
     ],
     "findings": [],
     "required_followups": []
   }
   ```

## Gate

- Any reviewer `decision: "BLOCK"` blocks implementation.
- Any reviewer `score < 3` blocks implementation.
- `python .agents/scripts/checklist.py .` must pass before `/code`.
