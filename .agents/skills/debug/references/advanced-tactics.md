# Advanced Debugging Tactics

Use these tactics when standard `/debug` steps get stuck on silent failures, memory/resource leaks, or nondeterministic bugs.

## 1. Minimal Reproducible Example (MRE) & Atomic Cycles

- **Small Payload:** Shrink inputs to the minimum viable case (e.g., a few rows instead of millions, a small mock object instead of production state) for fast restart cycles and clear value tracing.
- **Small Scope:** Isolate the failing component into a standalone script or minimal test case.
- **Atomic Debug Cycles:** Combine cleanup and execution into a single fast command (e.g., `rm -rf cache && <run-command>`) rather than sequential manual steps where a forgotten step invalidates your hypothesis.

## 2. Divide & Conquer (Bisection)

- **Code Bisection:** Insert an early `return` or hardcoded mock mid-pipeline to binary-search whether the defect lies in the first or second half.
- **History Bisection (`git bisect`):** Binary-search commit history when a previously working behavior regresses.

## 3. Process Inspection & Environment Debug Flags

When application logs are insufficient, inspect process boundaries and runtime diagnostics:

- **`strace` (Linux):** Trace system calls to diagnose silent permission errors, missing paths, or stalled network calls:
  ```bash
  strace -e openat,stat -f ./my_program
  ```
- **Verbose Runtime Flags:** Enable library/runtime diagnostic flags via environment variables such as `DEBUG=*`, `RUST_LOG=trace`, or `PYTHONFAULTHANDLER=1`.

## 4. Silent Failures & Nondeterminism

- **Silent Failures (Wrong output, no crash):** Feed known-good synthetic data (e.g., `[1.0, 2.0]`) and trace its exact transformation step-by-step across the pipeline.
- **Nondeterministic / Flaky Bugs:** Fix random seeds (e.g., `random.seed(42)`) and force single-threaded execution to isolate race conditions and ordering dependencies.

## 5. Discipline

- Verify every hypothesis with a failing regression test before modifying implementation code.
- Stop guessing: never alter code "just to see if it fixes it" without confirming root cause.
