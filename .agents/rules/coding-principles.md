---
trigger: always_on
description: "Karpathy, Ponytail 7-Step Laziness Ladder, Clean Code, Deep Modules, and Bounded Invariant Sweep."
---

# Pragmatic Coding Principles

1. **Think Before Coding:** State assumptions explicitly; if requirements or interpretations are ambiguous, ask instead of guessing silently.
2. **Simplicity First — 7-Step Laziness Ladder (Ponytail):** Before writing new code, stop at the first rung that works: (1) YAGNI -> (2) Reuse existing codebase helper -> (3) Stdlib -> (4) Native platform feature -> (5) Installed dependency -> (6) 1–3 lines -> (7) Minimal new code. (_"The best code is the code you never wrote."_)
3. **Clean Code & Modular Files (Deep Modules):**
   - **SRP & DRY:** Each function/class does one thing; extract shared helpers for real duplication or shared invariants (avoid premature 2-line abstractions).
   - **Small & Flat:** Keep functions concise (aim `<= 20` lines, `<= 3` args); prefer guard clauses / early returns and max 2 nesting levels.
   - **Self-Documenting Names:** Use intent-revealing names (`isActive`, `getUserById`) and named constants; comment _why_, never _what_.
   - **Deep Modules & Dependencies:** Group cohesive domain logic behind simple interfaces with unidirectional/acyclic dependencies; treat `~300–400` LOC or rising cognitive complexity as an **advisory warning** to split by domain (never create shallow 1-function wrapper files).
4. **Surgical Changes & Edit-Scope Precedence:**
   - **Precedence:** (1) Bugfix in existing large file -> `Surgical Changes` wins (fix in place); (2) New `>= ~60` LOC concern in `> 350` LOC file -> extract a cohesive Deep Module; (3) Greenfield -> design Vertical Slices upfront.
   - Clean up unused imports/variables created by your edits without refactoring unrelated code.
5. **Goal-Driven Execution & Bounded Invariant Sweep:**
   - Never claim completion without real verification proof (test, lint, or command output).
   - When fixing a systemic flaw, sweep all affected layers (Wire/Codec, Storage/Schema, State/Auth, API/Stream serialization) strictly bounded to code paths, tables, and payloads bearing that invariant.
