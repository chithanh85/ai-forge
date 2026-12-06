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
      process.stdout.write("{}\n");
      return;
    }
  }

  const root =
    (Array.isArray(payload.workspacePaths) && payload.workspacePaths[0]) ||
    payload.cwd ||
    process.cwd();

  const statePath = join(root, ".planning", "STATE.md");
  const manifestPath = join(root, ".awf", "manifest.json");
  if (!existsSync(statePath)) {
    process.stdout.write("{}\n");
    return;
  }

  let projectName = "project";
  if (existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
      projectName = manifest?.project?.name || projectName;
    } catch {
      // Ignore malformed manifest; checklist/doctor will report it.
    }
  }

  const stateLines = readFileSync(statePath, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .slice(0, 12)
    .join(" | ");

  const msg = `[AWF SessionStart] Project=${projectName}. Read .awf/policy/core.md and .planning/STATE.md before non-trivial work. State preview: ${stateLines}`;
  process.stdout.write(
    `${JSON.stringify({
      injectSteps: [
        {
          systemMessage: {
            systemMessage: msg,
          },
        },
      ],
    })}\n`,
  );
}

main();
