#!/usr/bin/env python3
"""
Test Runner - Unified test execution and coverage reporting.
Reads `.awf/manifest.json` (`toolchain.commands.test`) first, with portable
fallbacks for Node.js and Python repositories on Windows, macOS, and Linux.

Usage:
    python test_runner.py [project_path] [--coverage]
"""

import argparse
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Optional, Union

# Fix Windows console encoding
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except AttributeError:
    pass

ANSI_RE = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
PLACEHOLDER_PREFIXES = ("echo ", "echo'", 'echo"')


def _is_configured_command(cmd: Any) -> bool:
    if not isinstance(cmd, str):
        return False
    stripped = cmd.strip()
    if not stripped:
        return False
    lowered = stripped.lower()
    if lowered.startswith(PLACEHOLDER_PREFIXES) and "configure" in lowered:
        return False
    return "not_configured" not in lowered


def _read_json(path: Path) -> Optional[dict]:
    if not path.exists():
        return None
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def _detect_package_manager(
    project_path: Path, manifest: Optional[dict], pkg: Optional[dict]
) -> str:
    if manifest:
        pm = manifest.get("toolchain", {}).get("package_manager")
        if pm in ("npm", "pnpm", "yarn", "bun"):
            return pm
    if (project_path / "pnpm-lock.yaml").exists():
        return "pnpm"
    if (project_path / "yarn.lock").exists():
        return "yarn"
    if (project_path / "bun.lock").exists() or (project_path / "bun.lockb").exists():
        return "bun"
    if (project_path / "package-lock.json").exists():
        return "npm"
    if pkg:
        pm = str(pkg.get("packageManager", "")).split("@")[0]
        if pm in ("npm", "pnpm", "yarn", "bun"):
            return pm
    return "npm"


def _infer_node_framework(
    deps: dict, test_cmd_hint: str, fallback: str
) -> str:
    hint = test_cmd_hint.lower()
    if "vitest" in hint or "vitest" in deps:
        return "vitest"
    if "jest" in hint or "jest" in deps:
        return "jest"
    if "mocha" in hint or "mocha" in deps:
        return "mocha"
    if "node --test" in hint:
        return "node:test"
    if "pytest" in hint:
        return "pytest"
    return fallback


def _build_node_coverage_cmd(
    pkg_manager: str, scripts: dict, deps: dict, manifest_commands: dict
) -> Optional[Union[str, list]]:
    cov = manifest_commands.get("test:coverage") or manifest_commands.get("coverage")
    if _is_configured_command(cov):
        return cov.strip()
    if "test:coverage" in scripts:
        return [pkg_manager, "run", "test:coverage"]
    if "vitest" in deps:
        return ["npx", "vitest", "run", "--coverage"]
    if "jest" in deps:
        return ["npx", "jest", "--coverage"]
    return None


def detect_test_framework(project_path: Path) -> dict:
    """Detect test framework and commands from AWF manifest or repo files."""
    result: dict[str, Any] = {
        "type": "unknown",
        "framework": None,
        "cmd": None,
        "coverage_cmd": None,
    }

    manifest = _read_json(project_path / ".awf" / "manifest.json")
    pkg = _read_json(project_path / "package.json")
    scripts = pkg.get("scripts", {}) if isinstance(pkg, dict) else {}
    deps = (
        {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
        if isinstance(pkg, dict)
        else {}
    )
    has_python = (project_path / "pyproject.toml").exists() or (
        project_path / "requirements.txt"
    ).exists()
    pkg_manager = _detect_package_manager(project_path, manifest, pkg)

    manifest_commands = (
        manifest.get("toolchain", {}).get("commands", {})
        if isinstance(manifest, dict)
        and isinstance(manifest.get("toolchain"), dict)
        and isinstance(manifest["toolchain"].get("commands"), dict)
        else {}
    )

    manifest_test = manifest_commands.get("test")
    if _is_configured_command(manifest_test):
        assert isinstance(manifest_test, str)
        test_str = manifest_test.strip()
        if pkg is not None:
            result["type"] = "node"
            result["framework"] = _infer_node_framework(
                deps, f"{test_str} {scripts.get('test', '')}", "awf-manifest"
            )
            result["coverage_cmd"] = _build_node_coverage_cmd(
                pkg_manager, scripts, deps, manifest_commands
            )
        elif has_python:
            result["type"] = "python"
            result["framework"] = "pytest" if "pytest" in test_str.lower() else "awf-manifest"
            if "pytest" in test_str.lower():
                result["coverage_cmd"] = [
                    sys.executable,
                    "-m",
                    "pytest",
                    "--cov",
                    "--cov-report=term-missing",
                ]
        else:
            result["type"] = "awf"
            result["framework"] = "awf-manifest"
        result["cmd"] = test_str
        return result

    if pkg is not None:
        result["type"] = "node"
        if "test" in scripts and _is_configured_command(scripts.get("test")):
            result["framework"] = _infer_node_framework(
                deps, str(scripts.get("test", "")), f"{pkg_manager} test"
            )
            result["cmd"] = [pkg_manager, "test"]
            result["coverage_cmd"] = _build_node_coverage_cmd(
                pkg_manager, scripts, deps, manifest_commands
            )
            return result
        if "vitest" in deps:
            result["framework"] = "vitest"
            result["cmd"] = ["npx", "vitest", "run"]
            result["coverage_cmd"] = ["npx", "vitest", "run", "--coverage"]
            return result
        if "jest" in deps:
            result["framework"] = "jest"
            result["cmd"] = ["npx", "jest"]
            result["coverage_cmd"] = ["npx", "jest", "--coverage"]
            return result
        if "mocha" in deps:
            result["framework"] = "mocha"
            result["cmd"] = ["npx", "mocha"]
            return result

    if has_python:
        result["type"] = "python"
        if importlib.util.find_spec("pytest") is not None:
            result["framework"] = "pytest"
            result["cmd"] = [sys.executable, "-m", "pytest", "-v"]
            result["coverage_cmd"] = [
                sys.executable,
                "-m",
                "pytest",
                "--cov",
                "--cov-report=term-missing",
            ]
        else:
            result["framework"] = "unittest"
            result["cmd"] = [sys.executable, "-m", "unittest", "discover"]
        return result

    return result


def _resolve_list_command(cmd: list) -> list:
    exe = cmd[0]
    if exe in ("python", "python3"):
        resolved = sys.executable
    else:
        resolved = shutil.which(exe) or exe
    return [resolved, *cmd[1:]]


def _parse_test_counts(output: str) -> tuple[int, int, int]:
    clean = ANSI_RE.sub("", output or "")
    passed = 0
    failed = 0

    # Prefer explicit "Tests  X passed" / "Tests: X passed, Y failed" lines over Test Files
    tests_line = re.search(
        r"Tests(?::|\s+)\s*(?:(\d+)\s+failed[^\n]*?)?(\d+)\s+passed",
        clean,
        re.IGNORECASE,
    )
    if tests_line:
        failed = int(tests_line.group(1) or 0)
        passed = int(tests_line.group(2) or 0)
        return passed + failed, passed, failed

    m_pass = re.search(r"(\d+)\s+passed", clean, re.IGNORECASE)
    m_fail = re.search(r"(\d+)\s+failed", clean, re.IGNORECASE)
    if m_pass or m_fail:
        passed = int(m_pass.group(1)) if m_pass else 0
        failed = int(m_fail.group(1)) if m_fail else 0
        return passed + failed, passed, failed

    # node --test TAP (# pass N) or spec/default reporter (ℹ pass N)
    m_node_pass = re.search(r"^\s*[#ℹ]\s+pass\s+(\d+)", clean, re.MULTILINE)
    m_node_fail = re.search(r"^\s*[#ℹ]\s+fail\s+(\d+)", clean, re.MULTILINE)
    if m_node_pass or m_node_fail:
        passed = int(m_node_pass.group(1)) if m_node_pass else 0
        failed = int(m_node_fail.group(1)) if m_node_fail else 0
        return passed + failed, passed, failed

    return 0, 0, 0


def run_tests(cmd: Union[str, list], cwd: Path) -> dict:
    """Run tests portably and return structured results."""
    result = {
        "passed": False,
        "output": "",
        "error": "",
        "tests_run": 0,
        "tests_passed": 0,
        "tests_failed": 0,
    }

    try:
        if isinstance(cmd, str):
            proc = subprocess.run(
                cmd,
                cwd=str(cwd),
                shell=True,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=300,
            )
        else:
            resolved_cmd = _resolve_list_command(cmd)
            proc = subprocess.run(
                resolved_cmd,
                cwd=str(cwd),
                shell=False,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=300,
            )

        raw_out = proc.stdout or ""
        raw_err = proc.stderr or ""
        result["output"] = ANSI_RE.sub("", raw_out)[:3000]
        result["error"] = ANSI_RE.sub("", raw_err)[:500]
        result["passed"] = proc.returncode == 0

        total, passed, failed = _parse_test_counts(f"{raw_out}\n{raw_err}")
        result["tests_run"] = total
        result["tests_passed"] = passed
        result["tests_failed"] = failed

    except FileNotFoundError:
        missing = cmd if isinstance(cmd, str) else cmd[0]
        result["error"] = f"Command not found: {missing}"
    except subprocess.TimeoutExpired:
        result["error"] = "Timeout after 300s"
    except Exception as exc:
        result["error"] = str(exc)

    return result


def main():
    parser = argparse.ArgumentParser(
        description="Run project tests using .awf/manifest.json or detected framework"
    )
    parser.add_argument(
        "project_path", nargs="?", default=".", help="Project directory to test"
    )
    parser.add_argument(
        "--coverage", action="store_true", help="Run test coverage if configured"
    )
    args = parser.parse_args()

    project_path = Path(args.project_path).resolve()
    if not project_path.is_dir():
        print(json.dumps({"script": "test_runner", "error": f"Directory not found: {project_path}", "passed": False}))
        sys.exit(1)

    with_coverage = args.coverage

    print(f"\n{'='*60}")
    print("[TEST RUNNER] Unified Test Execution")
    print(f"{'='*60}")
    print(f"Project: {project_path}")
    print(f"Coverage: {'enabled' if with_coverage else 'disabled'}")
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    test_info = detect_test_framework(project_path)
    print(f"Type: {test_info['type']}")
    print(f"Framework: {test_info['framework']}")
    print("-" * 60)

    if not test_info["cmd"]:
        print("No test framework found for this project.")
        output = {
            "script": "test_runner",
            "project": str(project_path),
            "type": test_info["type"],
            "framework": None,
            "passed": True,
            "message": "No tests configured",
        }
        print(json.dumps(output, indent=2))
        sys.exit(0)

    cmd = (
        test_info["coverage_cmd"]
        if with_coverage and test_info["coverage_cmd"]
        else test_info["cmd"]
    )
    if with_coverage and not test_info["coverage_cmd"]:
        print("Coverage command not configured; running standard test suite.")

    cmd_display = cmd if isinstance(cmd, str) else " ".join(cmd)
    print(f"Running: {cmd_display}")
    print("-" * 60)

    result = run_tests(cmd, project_path)

    if result["output"]:
        lines = result["output"].split("\n")
        for line in lines[:30]:
            print(line)
        if len(lines) > 30:
            print(f"... ({len(lines) - 30} more lines)")

    print("\n" + "=" * 60)
    print("SUMMARY")
    print("=" * 60)

    if result["passed"]:
        print("[PASS] All tests passed")
    else:
        print("[FAIL] Some tests failed")
        if result["error"]:
            print(f"Error: {result['error'][:200]}")

    if result["tests_run"] > 0:
        print(
            f"Tests: {result['tests_run']} total, {result['tests_passed']} passed, {result['tests_failed']} failed"
        )

    output = {
        "script": "test_runner",
        "project": str(project_path),
        "type": test_info["type"],
        "framework": test_info["framework"],
        "tests_run": result["tests_run"],
        "tests_passed": result["tests_passed"],
        "tests_failed": result["tests_failed"],
        "passed": result["passed"],
    }

    print("\n" + json.dumps(output, indent=2))

    sys.exit(0 if result["passed"] else 1)


if __name__ == "__main__":
    main()
