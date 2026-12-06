---
name: obsidian-knowledge
description: Traverse and query the conceptual Obsidian Knowledge Graph of the project
---

# Obsidian Knowledge Graph Skill

---

## 🔴 MANDATORY: Context Loading (Auto-injected)

Before applying this skill, load project context:

1. Read `ARCHITECTURE.md` or `CODEBASE_INDEX.md` — understand current system
2. Check related existing code — `grep` for patterns this skill covers
3. Read `.planning/STATE.md` — understand current project phase
4. `recall()` from Second Brain — past lessons in this domain

> **RULE:** Never apply skill knowledge without checking what the project already does.
> **RULE:** Consistency with existing code > theoretical perfection.

This skill allows the AI to traverse the manual, human-crafted knowledge graph (Obsidian Vault) created by the developer. It is the conceptual counterpart to GitNexus.

## When to Use

- When you need to understand architectural decisions, SOPs, rules, or conceptual logic.
- When you see a reference to an Obsidian tag (e.g., `#architecture`) or a Wikilink (e.g., `[[system-status]]`).
- When you need to find all documents related to a specific feature concept.

## Available CLI Tool

You have access to a dedicated Python CLI tool: `.agents/scripts/obsidian_graph.py`.

### Commands

1. **Map the Vault:** (See how many files exist)

   ```bash
   python .agents/scripts/obsidian_graph.py list
   ```

2. **Get Info on a File:** (Shows outbound links and title)

   ```bash
   python .agents/scripts/obsidian_graph.py info "ARCHITECTURE"
   ```

3. **Search Wiki Content:**

   ```bash
   python .agents/scripts/obsidian_graph.py search "system-status"
   ```

## Best Practices for AI

1. **Use It in Preflight**: Default repo preflight is `docs/wiki-index.md`, then `python .agents/scripts/obsidian_graph.py info <concept>`, then GitNexus (`query` / `context`) for code navigation.
2. **Use the Wiki Layer**: For architecture/process/source questions, consult `docs/wiki-index.md` and relevant `docs/wiki/*` pages before opening huge canonical docs.
3. **Follow the Graph**: If a user asks you to implement a task based on a plan, first run `info` on related wiki concepts and read linked docs.
4. **Rule Hygiene**: If you modify `GEMINI.md` or `.agents/rules/*.md`, check affected wiki docs and workflows.
5. **Maintain Wiki Hygiene**: If you add or materially change `docs/wiki/*`, update `docs/wiki-index.md` and run `node scripts/awf/exec.mjs lint` / `npm run wiki:lint`.
6. **Ignore Noise Intentionally**: The CLI respects `.obsidian-graph-ignore` at repo root. Add vendored or archival trees there to keep conceptual scans focused and token-cheap.
7. **No Assumptions**: The Obsidian graph represents the explicit rules set by the human developer. Treat its contents as high-priority constraints.
