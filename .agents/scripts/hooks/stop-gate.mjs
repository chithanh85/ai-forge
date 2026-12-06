import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function readStdin() {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function main() {
  const raw = readStdin().trim();
  let payload = {};
  if (raw) {
    try {
      payload = JSON.parse(raw);
    } catch {
      process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
      return;
    }
  }

  // Always prevent infinite continuation loops.
  if (payload.continuationActive) {
    process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
    return;
  }

  const root =
    (Array.isArray(payload.workspacePaths) && payload.workspacePaths[0]) ||
    payload.cwd ||
    process.cwd();

  const currentMarker = join(root, ".agents", "artifacts", "current");
  if (!existsSync(currentMarker)) {
    process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
    return;
  }

  const checklistPath = join(root, ".agents", "scripts", "checklist.py");
  if (!existsSync(checklistPath)) {
    process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
    return;
  }

  const pythonExe =
    process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
  const check = spawnSync(pythonExe, [checklistPath, root], {
    encoding: "utf8",
    timeout: 8000,
  });

  if (check.status === 0) {
    process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
    return;
  }

  process.stdout.write(
    `${JSON.stringify({
      decision: "continue",
      reason:
        "AWF Stop gate: active artifact run failed checklist.py validation. Complete verification before finishing.",
    })}\n`,
  );
}

main();
