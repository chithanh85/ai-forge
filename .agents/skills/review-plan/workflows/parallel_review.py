"""Antigravity Dynamic Workflow (`run_workflow`) for parallel AWF plan review.

Pass `args = {"slug": "<feature-slug>", "hydrated_context": "<optional text>"}`.
Returns a JSON-serializable dict matching `.agents/artifacts/<run-id>/review-decision.json`.
"""

slug = args.get("slug", "active-plan")
hydrated = args.get("hydrated_context", "")

REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "name": {"type": "string"},
        "decision": {"type": "string", "enum": ["APPROVE", "REQUEST_CHANGES", "BLOCK"]},
        "score": {"type": "integer", "minimum": 0, "maximum": 5},
        "findings": {"type": "array", "items": {"type": "string"}},
        "required_followups": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["name", "decision", "score", "findings", "required_followups"],
}

phase("Hydrate Plan Context")
if not hydrated:
    hydrated = await call_tool(
        "run_command",
        CommandLine=f"python .agents/scripts/plan_hydrate.py context {slug}",
        WaitMsBeforeAsync=5000,
        toolSummary=f"Hydrate plan {slug}",
    )

phase("Parallel Plan Review")
review_targets = [
    ("architecture-reviewer", "architecture fit, dependency risk, security, and operability"),
    ("experience-reviewer", "developer/user ergonomics, clarity, and testable acceptance criteria"),
]

results = await parallel(
    review_targets,
    lambda item: agent(
        prompt=(
            f"You are {item[0]}. Review split plan '{slug}' focusing on {item[1]}.\n\n"
            f"Hydrated plan context:\n{hydrated}\n\n"
            "Score 0-5 (any score < 3 or BLOCK blocks implementation). "
            "Return structured JSON via finish."
        ),
        schema=REVIEW_SCHEMA,
        role=item[0],
        type_name=item[0],
        workspace="inherit",
    ),
)

blocked = any(r["decision"] == "BLOCK" or r["score"] < 3 for r in results)
changes_requested = any(r["decision"] == "REQUEST_CHANGES" for r in results)
overall = "BLOCK" if blocked else ("REQUEST_CHANGES" if changes_requested else "APPROVE")

log(f"Plan review for '{slug}': {overall} ({len(results)} reviewers)")
{"decision": overall, "reviewers": results}

