#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const VALID_ANTIGRAVITY_TOOLS = new Set([
  "read_file",
  "edit_file",
  "write_file",
  "run_command",
  "manage_task",
  "search_web",
  "send_message",
]);

const VALID_RULE_TRIGGERS = new Set([
  "always_on",
  "model_decision",
  "glob",
  "manual",
]);

const VALID_HOOK_EVENTS = new Set([
  "SessionStart",
  "PreToolUse",
  "PostToolUse",
  "PreInvocation",
  "PostInvocation",
  "Stop",
]);

const MAX_RULE_BYTES = 24000;
const MAX_SKILL_BODY_BYTES = 24000;
const MAX_SKILL_DESCRIPTION_CHARS = 1024;

function parseArgs(argv) {
  const out = { root: process.cwd() };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root") out.root = argv[++i] ?? "";
    else if (argv[i] === "--help" || argv[i] === "-h") out.help = true;
    else throw new Error(`Unknown option: ${argv[i]}`);
  }
  return out;
}

function readText(path) {
  if (!existsSync(path)) return "";
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
}

function walkFiles(root) {
  if (!existsSync(root)) return [];
  const out = [];
  const stack = [root];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) stack.push(path);
      else out.push(path);
    }
  }
  return out;
}

function detectManager(root) {
  if (existsSync(join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(root, "yarn.lock"))) return "yarn";
  if (existsSync(join(root, "bun.lock")) || existsSync(join(root, "bun.lockb")))
    return "bun";
  if (existsSync(join(root, "package-lock.json"))) return "npm";
  const packageJsonPath = join(root, "package.json");
  if (existsSync(packageJsonPath)) {
    try {
      const pkg = JSON.parse(readFileSync(packageJsonPath, "utf8"));
      const manager = String(pkg.packageManager || "").split("@")[0];
      if (["npm", "pnpm", "yarn", "bun"].includes(manager)) return manager;
    } catch {
      // Invalid package.json will be reported by build/project checks.
    }
  }
  return "npm";
}

function add(findings, level, id, detail, fix = "") {
  findings.push({ level, id, detail, fix });
}

function parseFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "");
  const match = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;
  return { fm: match[1], body: match[2] };
}

function extractScalar(fm, key) {
  const lines = fm.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const m = line.match(new RegExp(`^${key}:\\s*(.*)$`));
    if (!m) continue;
    const raw = m[1].trim();
    if (raw === ">-" || raw === ">" || raw === "|" || raw === "|-") {
      const collected = [];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (/^[a-zA-Z0-9_-]+:/.test(lines[j])) break;
        collected.push(lines[j].trim());
      }
      return collected.filter(Boolean).join(" ");
    }
    return raw.replace(/^["']|["']$/g, "");
  }
  return "";
}

function extractList(fm, key) {
  const lines = fm.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(new RegExp(`^${key}:\\s*(.*)$`));
    if (!m) continue;
    const inline = m[1].trim();
    if (inline.startsWith("[") && inline.endsWith("]")) {
      return inline
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    }
    const items = [];
    for (let j = i + 1; j < lines.length; j += 1) {
      const itemMatch = lines[j].match(/^\s*-\s+(.+)$/);
      if (itemMatch) {
        items.push(itemMatch[1].trim().replace(/^["']|["']$/g, ""));
      } else if (/^[a-zA-Z0-9_-]+:/.test(lines[j])) {
        break;
      }
    }
    return items;
  }
  return [];
}

function checkManifest(resolvedRoot, findings) {
  const manifestPath = join(resolvedRoot, ".awf", "manifest.json");
  if (!existsSync(manifestPath)) {
    add(
      findings,
      "FAIL",
      "manifest",
      ".awf/manifest.json is missing",
      "Run AWF init.",
    );
    return null;
  }
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const target = manifest?.platform?.target;
    if (manifest.schema_version === 2 && target === "antigravity") {
      add(
        findings,
        "PASS",
        "manifest",
        `schema v${manifest.schema_version} (target=${target})`,
      );
    } else if (manifest.schema_version === 2) {
      add(
        findings,
        "FAIL",
        "manifest",
        `unexpected platform.target=${target}`,
        "Set platform.target to 'antigravity'.",
      );
    } else {
      add(
        findings,
        "WARN",
        "manifest",
        `legacy schema v${manifest.schema_version ?? "?"}`,
        "Upgrade manifest to schema v2.",
      );
    }
    const detected = detectManager(resolvedRoot);
    const configured = manifest?.toolchain?.package_manager;
    if (detected === configured)
      add(findings, "PASS", "package-manager", detected);
    else
      add(
        findings,
        "FAIL",
        "package-manager",
        `manifest=${configured}, detected=${detected}`,
        "Run AWF init/sync after lockfile changes.",
      );
    return manifest;
  } catch (error) {
    add(findings, "FAIL", "manifest", `invalid JSON: ${error.message}`);
    return null;
  }
}

function checkGeminiAdapter(resolvedRoot, findings) {
  const geminiPath = join(resolvedRoot, "GEMINI.md");
  const text = readText(geminiPath);
  if (!text) {
    add(
      findings,
      "FAIL",
      "adapter:GEMINI.md",
      "GEMINI.md is missing",
      "Run node scripts/awf/sync.mjs --root .",
    );
    return;
  }
  const starts = (text.match(/<!-- awf:managed:start -->/g) ?? []).length;
  const ends = (text.match(/<!-- awf:managed:end -->/g) ?? []).length;
  const hasBom = text.charCodeAt(0) === 0xfeff;
  const hasFrontmatter = /^---\r?\n[\s\S]*?\r?\n---/.test(
    text.replace(/^\uFEFF/, ""),
  );
  const bytes = Buffer.byteLength(text, "utf8");
  if (starts !== 1 || ends !== 1) {
    add(
      findings,
      "WARN",
      "adapter:GEMINI.md",
      `managed markers start=${starts}, end=${ends}`,
      "Run node scripts/awf/sync.mjs --root .",
    );
  } else if (hasBom || hasFrontmatter) {
    add(
      findings,
      "FAIL",
      "adapter:GEMINI.md",
      `BOM=${hasBom}, frontmatter=${hasFrontmatter}`,
      "Root GEMINI.md must not start with BOM or YAML frontmatter.",
    );
  } else if (bytes > MAX_RULE_BYTES) {
    add(
      findings,
      "WARN",
      "adapter:GEMINI.md",
      `${bytes} bytes exceeds 24,000-byte limit`,
      "Keep GEMINI.md under 24 KB.",
    );
  } else {
    add(
      findings,
      "PASS",
      "adapter:GEMINI.md",
      `managed region present (${bytes} bytes)`,
    );
  }
}

function checkLegacyClean(resolvedRoot, findings) {
  const legacyArtifacts = [
    "CLAUDE.md",
    "AGENTS.md",
    ".claude",
    ".clawpatch",
    ".codex",
    ".mcp.json",
    join(".agent", "workflows"),
    join(".agents", "workflows"),
  ].filter((rel) => existsSync(join(resolvedRoot, rel)));
  if (legacyArtifacts.length) {
    add(
      findings,
      "FAIL",
      "legacy-clean",
      `legacy multi-client/deprecated items present: ${legacyArtifacts.join(", ")}`,
      "Remove legacy client configs and deprecated workflows/ folders.",
    );
  } else {
    add(
      findings,
      "PASS",
      "legacy-clean",
      "no legacy multi-client files or deprecated workflows",
    );
  }
}

function checkRules(resolvedRoot, findings) {
  const rulesDir = join(resolvedRoot, ".agents", "rules");
  if (!existsSync(rulesDir)) {
    add(findings, "PASS", "rules", "no .agents/rules directory");
    return;
  }
  const ruleFiles = readdirSync(rulesDir, { withFileTypes: true }).filter(
    (d) => d.isFile() && d.name.endsWith(".md"),
  );
  const bad = [];
  for (const entry of ruleFiles) {
    const filePath = join(rulesDir, entry.name);
    const text = readText(filePath);
    const bytes = Buffer.byteLength(text, "utf8");
    const parsed = parseFrontmatter(text);
    if (!parsed) {
      bad.push(`${entry.name} (missing YAML frontmatter)`);
      continue;
    }
    const trigger = extractScalar(parsed.fm, "trigger");
    if (!VALID_RULE_TRIGGERS.has(trigger)) {
      bad.push(`${entry.name} (invalid trigger '${trigger}')`);
      continue;
    }
    if (
      trigger === "model_decision" &&
      !extractScalar(parsed.fm, "description")
    ) {
      bad.push(`${entry.name} (model_decision missing description)`);
      continue;
    }
    if (
      trigger === "glob" &&
      !extractScalar(parsed.fm, "globs") &&
      !extractScalar(parsed.fm, "glob")
    ) {
      bad.push(`${entry.name} (glob trigger missing globs)`);
      continue;
    }
    if (bytes > MAX_RULE_BYTES) {
      bad.push(`${entry.name} (${bytes} bytes > ${MAX_RULE_BYTES})`);
    }
  }
  if (bad.length)
    add(
      findings,
      "FAIL",
      "rules",
      bad.join("; "),
      "Fix rule frontmatter or split files over 24 KB.",
    );
  else add(findings, "PASS", "rules", `${ruleFiles.length} valid rule file(s)`);
}

function checkSubagents(resolvedRoot, findings) {
  const agentsDir = join(resolvedRoot, ".agents", "agents");
  if (!existsSync(agentsDir)) {
    add(findings, "PASS", "subagents", "no .agents/agents directory");
    return;
  }
  const agentFiles = readdirSync(agentsDir, { withFileTypes: true }).filter(
    (d) => d.isFile() && d.name.endsWith(".md"),
  );
  const bad = [];
  for (const entry of agentFiles) {
    const text = readText(join(agentsDir, entry.name));
    const parsed = parseFrontmatter(text);
    if (!parsed) {
      bad.push(`${entry.name} (missing frontmatter)`);
      continue;
    }
    const tools = extractList(parsed.fm, "tools");
    const invalidTools = tools.filter((t) => !VALID_ANTIGRAVITY_TOOLS.has(t));
    if (invalidTools.length) {
      bad.push(`${entry.name} (invalid tools: ${invalidTools.join(", ")})`);
    }
    const skills = extractList(parsed.fm, "skills");
    for (const s of skills) {
      if (s.startsWith("skills/")) {
        const skillName = s.slice("skills/".length);
        if (
          !existsSync(
            join(resolvedRoot, ".agents", "skills", skillName, "SKILL.md"),
          )
        ) {
          bad.push(`${entry.name} (missing workspace skill: ${s})`);
        }
      }
    }
  }
  if (bad.length)
    add(
      findings,
      "FAIL",
      "subagents",
      bad.join("; "),
      "Use valid Antigravity tool names and existing .agents/skills/<name>/SKILL.md paths.",
    );
  else
    add(
      findings,
      "PASS",
      "subagents",
      `${agentFiles.length} valid custom subagent(s)`,
    );
}

function checkSkills(resolvedRoot, findings) {
  const skillsDir = join(resolvedRoot, ".agents", "skills");
  if (!existsSync(skillsDir)) {
    add(findings, "PASS", "skills", "no .agents/skills directory");
    return;
  }
  const skillDirs = readdirSync(skillsDir, { withFileTypes: true }).filter(
    (d) => d.isDirectory(),
  );
  const bad = [];
  for (const entry of skillDirs) {
    const skillPath = join(skillsDir, entry.name, "SKILL.md");
    if (!existsSync(skillPath)) {
      bad.push(`${entry.name} (missing SKILL.md)`);
      continue;
    }
    const parsed = parseFrontmatter(readText(skillPath));
    if (!parsed) {
      bad.push(`${entry.name}/SKILL.md (missing frontmatter)`);
      continue;
    }
    const desc = extractScalar(parsed.fm, "description");
    if (!desc) bad.push(`${entry.name} (empty description)`);
    else if (desc.length > MAX_SKILL_DESCRIPTION_CHARS)
      bad.push(
        `${entry.name} (description > ${MAX_SKILL_DESCRIPTION_CHARS} chars)`,
      );
    const bodyBytes = Buffer.byteLength(parsed.body, "utf8");
    if (bodyBytes > MAX_SKILL_BODY_BYTES) {
      bad.push(
        `${entry.name} (body ${bodyBytes} bytes > ${MAX_SKILL_BODY_BYTES})`,
      );
    }
  }
  // Check for unindexed nested SKILL.md deeper than 1 level
  const allSkillFiles = walkFiles(skillsDir).filter((p) =>
    p.endsWith("SKILL.md"),
  );
  const nested = allSkillFiles.filter((p) => {
    const rel = p.slice(skillsDir.length + 1).split(/[\\/]/);
    return rel.length > 2;
  });
  if (nested.length) {
    bad.push(`${nested.length} nested SKILL.md beyond 1-level scan`);
  }
  if (bad.length)
    add(
      findings,
      "FAIL",
      "skills",
      bad.join("; "),
      "Keep skills 1-level deep with valid SKILL.md frontmatter and <= 24 KB body.",
    );
  else add(findings, "PASS", "skills", `${skillDirs.length} valid skill(s)`);
}

function collectHookCommands(entries) {
  if (!Array.isArray(entries)) return [];
  const commands = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    if (typeof entry.command === "string") commands.push(entry.command);
    if (Array.isArray(entry.hooks)) {
      for (const nested of entry.hooks) {
        if (nested && typeof nested.command === "string")
          commands.push(nested.command);
      }
    }
  }
  return commands;
}

function checkHooksAndMcp(resolvedRoot, manifest, findings) {
  const hooksPath = join(resolvedRoot, ".agents", "hooks.json");
  if (existsSync(hooksPath)) {
    try {
      const hooks = JSON.parse(readText(hooksPath));
      const badEvents = [];
      const missingScripts = [];
      for (const [hookName, cfg] of Object.entries(hooks)) {
        for (const [key, value] of Object.entries(cfg || {})) {
          if (key === "enabled") continue;
          if (!VALID_HOOK_EVENTS.has(key)) {
            badEvents.push(`${hookName}.${key}`);
            continue;
          }
          for (const cmd of collectHookCommands(value)) {
            for (const token of cmd.trim().split(/\s+/)) {
              const cleanToken = token.replace(/^["']|["']$/g, "");
              if (cleanToken.startsWith("./") || cleanToken.startsWith("../")) {
                const target = resolve(resolvedRoot, ".agents", cleanToken);
                if (!existsSync(target)) {
                  missingScripts.push(`${hookName}.${key}:${cleanToken}`);
                }
              }
            }
          }
        }
      }
      const hookIssues = [];
      if (badEvents.length)
        hookIssues.push(`unsupported hook events: ${badEvents.join(", ")}`);
      if (missingScripts.length)
        hookIssues.push(`missing hook scripts: ${missingScripts.join(", ")}`);
      if (hookIssues.length)
        add(findings, "FAIL", "hooks", hookIssues.join("; "));
      else
        add(
          findings,
          "PASS",
          "hooks",
          `${Object.keys(hooks).length} hook group(s) valid`,
        );
    } catch (error) {
      add(
        findings,
        "FAIL",
        "hooks",
        `invalid JSON in .agents/hooks.json: ${error.message}`,
      );
    }
  } else {
    add(findings, "PASS", "hooks", "no .agents/hooks.json configured");
  }

  const mcpPath = join(resolvedRoot, ".agents", "mcp_config.json");
  if (existsSync(mcpPath)) {
    const raw = readText(mcpPath);
    try {
      const cfg = JSON.parse(raw);
      if (/@latest\b/.test(raw)) {
        add(
          findings,
          "FAIL",
          "mcp-config",
          "runtime @latest found in .agents/mcp_config.json",
          "Pin executable package versions.",
        );
      } else {
        const servers = cfg?.mcpServers || {};
        const legacySse = Object.entries(servers)
          .filter(([, s]) => s && ("sseUrl" in s || "httpUrl" in s))
          .map(([name]) => name);
        if (legacySse.length) {
          add(
            findings,
            "FAIL",
            "mcp-config",
            `deprecated sseUrl/httpUrl in: ${legacySse.join(", ")}`,
            "Use Streamable HTTP 'serverUrl' or 'url'.",
          );
        } else if (
          manifest?.integrations?.gitnexus === false &&
          servers.gitnexus
        ) {
          add(
            findings,
            "WARN",
            "mcp-config",
            "gitnexus MCP server registered while integrations.gitnexus=false",
            "Run node scripts/awf/configure.mjs --root . --integration gitnexus=false (or true).",
          );
        } else {
          add(
            findings,
            "PASS",
            "mcp-config",
            `${Object.keys(servers).length} MCP server(s) pinned and valid`,
          );
        }
      }
    } catch (error) {
      add(
        findings,
        "FAIL",
        "mcp-config",
        `invalid JSON in .agents/mcp_config.json: ${error.message}`,
      );
    }
  } else {
    add(
      findings,
      "PASS",
      "mcp-config",
      "no .agents/mcp_config.json configured",
    );
  }
}

export function diagnoseAwf({ root = process.cwd() } = {}) {
  const resolvedRoot = resolve(root);
  const findings = [];

  const manifest = checkManifest(resolvedRoot, findings);
  checkGeminiAdapter(resolvedRoot, findings);
  checkLegacyClean(resolvedRoot, findings);
  checkRules(resolvedRoot, findings);
  checkSubagents(resolvedRoot, findings);
  checkSkills(resolvedRoot, findings);
  checkHooksAndMcp(resolvedRoot, manifest, findings);

  const managedFiles = [
    ...walkFiles(join(resolvedRoot, ".agents", "skills")).filter(
      (file) =>
        file.endsWith("SKILL.md") || file.includes(`${join("workflows", "")}`),
    ),
    ...walkFiles(join(resolvedRoot, ".agents", "agents")),
    ...walkFiles(join(resolvedRoot, ".agents", "rules")),
  ];
  const dangerous = [];
  const modelPins = [];
  for (const file of managedFiles) {
    const text = readText(file);
    if (
      /danger-full-access|dangerously-bypass-(approvals-and-sandbox|hook-trust)|--dangerously-skip-permissions/.test(
        text,
      )
    ) {
      dangerous.push(file);
    }
    if (/\b(?:gpt|gemini|claude)-\d[\w.-]*\b/i.test(text)) {
      modelPins.push(file);
    }
  }
  if (dangerous.length)
    add(
      findings,
      "FAIL",
      "unsafe-bypass",
      `${dangerous.length} managed file(s) bypass client safety`,
      "Remove shared safety bypass flags.",
    );
  else add(findings, "PASS", "unsafe-bypass", "no managed safety bypass flags");
  if (modelPins.length)
    add(
      findings,
      "WARN",
      "model-pins",
      `${modelPins.length} managed file(s) contain concrete model identifiers`,
      "Prefer capability roles or user/client model selection.",
    );
  else
    add(
      findings,
      "PASS",
      "model-pins",
      "no concrete model pins in managed customizations",
    );

  const pkgPath = join(resolvedRoot, "package.json");
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      const build = String(pkg?.scripts?.build ?? "");
      if (/\becho\b.*configure.*build/i.test(build))
        add(
          findings,
          "WARN",
          "build",
          "build command is a placeholder",
          "Treat project build as NOT_CONFIGURED until a real build exists.",
        );
      else if (build) add(findings, "PASS", "build", build);
      else add(findings, "WARN", "build", "no build command configured");
    } catch {
      add(findings, "WARN", "build", "package.json could not be parsed");
    }
  }

  return findings;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("Usage: node scripts/awf/doctor.mjs [--root PATH]\n");
    return;
  }
  const findings = diagnoseAwf({ root: args.root });
  const weights = { PASS: 0, WARN: 1, FAIL: 3 };
  const penalty = findings.reduce(
    (sum, finding) => sum + weights[finding.level],
    0,
  );
  const score = Math.max(0, 100 - penalty * 5);
  process.stdout.write(`AWF Doctor: ${score}/100\n`);
  for (const finding of findings) {
    process.stdout.write(
      `${finding.level.padEnd(4)} ${finding.id}: ${finding.detail}\n`,
    );
    if (finding.fix) process.stdout.write(`     Fix: ${finding.fix}\n`);
  }
  if (findings.some((finding) => finding.level === "FAIL"))
    process.exitCode = 1;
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
