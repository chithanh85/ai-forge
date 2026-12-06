import { readFileSync } from "node:fs";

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
      process.stdout.write(`${JSON.stringify({ decision: "ask" })}\n`);
      return;
    }
  }

  const cmd = String(
    payload?.toolCall?.args?.CommandLine ||
      payload?.toolCall?.args?.command ||
      "",
  );

  const forcePushProtected =
    /\bgit\s+push\s+.*(?:--force|-f)\b.*\b(main|master)\b/i.test(cmd);
  if (forcePushProtected) {
    process.stdout.write(
      `${JSON.stringify({
        decision: "deny",
        reason:
          "Blocked by AWF PreToolUse guard: force-pushing to main/master is disabled.",
      })}\n`,
    );
    return;
  }

  const strictReset =
    process.env.AWF_STRICT_GIT_GUARD === "1" &&
    /\bgit\s+reset\s+--hard\b/i.test(cmd);
  if (strictReset) {
    process.stdout.write(
      `${JSON.stringify({
        decision: "deny",
        reason:
          "Blocked by AWF PreToolUse guard: git reset --hard denied while AWF_STRICT_GIT_GUARD=1.",
      })}\n`,
    );
    return;
  }

  process.stdout.write(`${JSON.stringify({ decision: "ask" })}\n`);
}

main();
