"""Antigravity Dynamic Workflow (`run_workflow`) for parallel security audit fan-out.

Pass `args = {"scope_glob": "src/**/*", "chunk_size": 10}` (optional).
"""

scope_glob = args.get("scope_glob", "")
chunk_size = int(args.get("chunk_size", 10))

FINDING_SCHEMA = {
    "type": "object",
    "properties": {
        "files_reviewed": {"type": "array", "items": {"type": "string"}},
        "critical": {"type": "array", "items": {"type": "string"}},
        "high": {"type": "array", "items": {"type": "string"}},
        "medium": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
    },
    "required": ["files_reviewed", "critical", "high", "medium", "summary"],
}

phase("Discover Target Files")
file_list_raw = await call_tool(
    "run_command",
    CommandLine="git ls-files",
    WaitMsBeforeAsync=5000,
    toolSummary="List tracked repository files for audit",
)
files = [
    line.strip()
    for line in file_list_raw.splitlines()
    if line.strip()
    and not line.strip().startswith(("node_modules/", "dist/", "build/", "vbsec-reports/", ".git/"))
]
if scope_glob:
    files = [f for f in files if scope_glob in f]

chunks = [files[i : i + chunk_size] for i in range(0, len(files), chunk_size)] or [[]]

phase("Parallel Security Audit")
reports = await parallel(
    chunks,
    lambda chunk: agent(
        prompt=(
            "Audit these files using reasoning-first L1-L4 data-flow analysis from "
            ".agents/skills/vbs-scan-security/SKILL.md, .agents/skills/audit/SKILL.md, and .agents/skills/audit/checklists.md. "
            f"Files:\n{chr(10).join(chunk)}\n\nReturn structured JSON via finish."
        ),
        schema=FINDING_SCHEMA,
        role=f"Security audit ({len(chunk)} files)",
        type_name="security-auditor",
        workspace="inherit",
        model="pro",
    ),
)

all_critical = [item for r in reports for item in r["critical"]]
all_high = [item for r in reports for item in r["high"]]
verdict = "FAIL" if all_critical else ("WARN" if all_high else "PASS")
log(f"Audit verdict: {verdict} (critical={len(all_critical)}, high={len(all_high)})")
{"verdict": verdict, "critical": all_critical, "high": all_high, "chunks": len(chunks)}

