#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const START = "<!-- awf:managed:start -->";
const END = "<!-- awf:managed:end -->";

function parseArgs(argv) {
  const out = { root: process.cwd() };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--root") out.root = argv[++i] ?? "";
    else if (arg === "--help" || arg === "-h") out.help = true;
    else throw new Error(`Unknown option: ${arg}`);
  }
  return out;
}

function readManifest(root) {
  const path = join(root, ".awf", "manifest.json");
  if (!existsSync(path))
    throw new Error(".awf/manifest.json not found. Run AWF init first.");
  return JSON.parse(readFileSync(path, "utf8"));
}

function managedBlock(manifest) {
  const name = manifest?.project?.name ?? "project";
  const manager = manifest?.toolchain?.package_manager ?? "auto";
  const customizationRoot = manifest?.platform?.customization_root ?? ".agents";
  return `${START}\n# AWF Antigravity Adapter\n\n- Project: **${name}**\n- Platform: **Google Antigravity** (\`${customizationRoot}/\`)\n- Package manager: **${manager}**\n- MUST read \`.awf/policy/core.md\` before non-trivial work.\n- MUST consult \`${customizationRoot}/rules/rationalization-prevention.md\` before code writing or completion claims.\n- Resolve quality commands from \`.awf/manifest.json\` (or \`node scripts/awf/exec.mjs <key>\`); do not hard-code a package manager.\n- Model/provider selection is client/user-owned (supports Antigravity's dual-model \`Orchestrator\` Planner <-> Executor loop via \`exit_plan_mode\` / \`enter_plan_mode\`).\n- Optional integrations are capability-detected and must degrade gracefully.\n- Use Antigravity-native tools (\`invoke_subagent\`, \`run_workflow\`, \`ask_question\`, \`Orchestrator\`, \`/plan\`, \`/grill-me\`, \`/boost\`, \`/swarm\`, \`/teamwork\`, \`/browser\`) when available; do not invent unsupported capabilities.\n${END}`;
}

function stripLeadingBomAndFrontmatter(text) {
  let clean = text.replace(/^\uFEFF/, "");
  if (clean.startsWith("---\n") || clean.startsWith("---\r\n")) {
    clean = clean.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "");
  }
  return clean;
}

function mergeManaged(current, block) {
  const clean = stripLeadingBomAndFrontmatter(current);
  const start = clean.indexOf(START);
  const end = clean.indexOf(END);
  if (start >= 0 && end >= start) {
    const tailStart = end + END.length;
    return `${clean.slice(0, start)}${block}${clean.slice(tailStart)}`;
  }
  if (!clean.trim()) return `${block}\n`;
  return `${block}\n\n${clean}`;
}

function syncFile(path, block) {
  const current = existsSync(path) ? readFileSync(path, "utf8") : "";
  const next = mergeManaged(current, block);
  if (next !== current) writeFileSync(path, next, "utf8");
}

export function syncAwf({ root = process.cwd() } = {}) {
  const resolvedRoot = resolve(root);
  const manifest = readManifest(resolvedRoot);
  syncFile(join(resolvedRoot, "GEMINI.md"), managedBlock(manifest));
  return manifest;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("Usage: node scripts/awf/sync.mjs [--root PATH]\n");
    return;
  }
  const manifest = syncAwf({ root: args.root });
  process.stdout.write(
    `AWF Antigravity adapter synced for ${manifest.project.name}.\n`,
  );
}

const invoked =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
