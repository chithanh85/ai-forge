/// <reference types="node" />

import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, test } from "vitest";

const doctorScript = resolve("scripts/awf/doctor.mjs");
const VALID_TOOLS = new Set([
  "read_file",
  "edit_file",
  "write_file",
  "run_command",
  "manage_task",
  "search_web",
  "send_message",
]);
const VALID_TRIGGERS = new Set([
  "always_on",
  "model_decision",
  "glob",
  "manual",
]);

const tempRoots: string[] = [];

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

function parseFrontmatter(text: string) {
  const match = text
    .replace(/^\uFEFF/, "")
    .match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;
  return { fm: match[1], body: match[2] };
}

function extractScalar(fm: string, key: string): string {
  const lines = fm.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(new RegExp(`^${key}:\\s*(.*)$`));
    if (!m) continue;
    const raw = m[1].trim();
    if ([">-", ">", "|", "|-"].includes(raw)) {
      const parts: string[] = [];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (/^[a-zA-Z0-9_-]+:/.test(lines[j])) break;
        parts.push(lines[j].trim());
      }
      return parts.filter(Boolean).join(" ");
    }
    return raw.replace(/^["']|["']$/g, "");
  }
  return "";
}

function extractList(fm: string, key: string): string[] {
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
    const items: string[] = [];
    for (let j = i + 1; j < lines.length; j += 1) {
      const itemMatch = lines[j].match(/^\s*-\s+(.+)$/);
      if (itemMatch)
        items.push(itemMatch[1].trim().replace(/^["']|["']$/g, ""));
      else if (/^[a-zA-Z0-9_-]+:/.test(lines[j])) break;
    }
    return items;
  }
  return [];
}

describe("Antigravity v5.0 customizations", () => {
  test("GEMINI.md has no BOM or YAML frontmatter, mentions Orchestrator, and stays under 24 KB", () => {
    const text = readFileSync(resolve("GEMINI.md"), "utf8");
    expect(text.charCodeAt(0)).not.toBe(0xfeff);
    expect(text.startsWith("---")).toBe(false);
    expect(text).toContain("Orchestrator");
    expect(Buffer.byteLength(text, "utf8")).toBeLessThanOrEqual(24000);
  });

  test("all .agents/rules/*.md have valid YAML triggers and stay under 24 KB", () => {
    const rulesDir = resolve(".agents/rules");
    const files = readdirSync(rulesDir).filter((f) => f.endsWith(".md"));
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      const text = readFileSync(join(rulesDir, file), "utf8");
      expect(Buffer.byteLength(text, "utf8")).toBeLessThanOrEqual(24000);
      const parsed = parseFrontmatter(text);
      expect(parsed, `${file} must have frontmatter`).not.toBeNull();
      const trigger = extractScalar(parsed!.fm, "trigger");
      expect(VALID_TRIGGERS.has(trigger), `${file} trigger=${trigger}`).toBe(
        true,
      );
      if (trigger === "model_decision") {
        expect(extractScalar(parsed!.fm, "description").length).toBeGreaterThan(
          0,
        );
      }
    }
  });

  test("all 17 .agents/agents/*.md subagents use valid Antigravity tools and existing workspace skills", () => {
    const agentsDir = resolve(".agents/agents");
    const files = readdirSync(agentsDir).filter((f) => f.endsWith(".md"));
    expect(files.length).toBe(17);

    for (const file of files) {
      const parsed = parseFrontmatter(
        readFileSync(join(agentsDir, file), "utf8"),
      );
      expect(parsed, `${file} missing frontmatter`).not.toBeNull();
      expect(extractScalar(parsed!.fm, "subagent"), `${file} subagent`).toBe(
        "true",
      );
      expect(extractScalar(parsed!.fm, "mainAgent"), `${file} mainAgent`).toBe(
        "false",
      );
      const tools = extractList(parsed!.fm, "tools");
      expect(tools.length, `${file} missing tools`).toBeGreaterThan(0);
      for (const tool of tools) {
        expect(VALID_TOOLS.has(tool), `${file} invalid tool: ${tool}`).toBe(
          true,
        );
      }
      const skills = extractList(parsed!.fm, "skills");
      for (const s of skills) {
        if (s.startsWith("skills/")) {
          const name = s.slice("skills/".length);
          expect(
            existsSync(resolve(".agents/skills", name, "SKILL.md")),
            `${file} missing skill ${s}`,
          ).toBe(true);
        }
      }
    }
  });

  test("all 40 .agents/skills/*/SKILL.md follow Antigravity budget & depth rules with zero legacy workflows", () => {
    expect(existsSync(resolve(".agent/workflows"))).toBe(false);
    expect(existsSync(resolve(".agents/workflows"))).toBe(false);

    const skillsDir = resolve(".agents/skills");
    const dirs = readdirSync(skillsDir, { withFileTypes: true }).filter((d) =>
      d.isDirectory(),
    );
    expect(dirs.length).toBe(40);

    for (const dir of dirs) {
      const skillPath = join(skillsDir, dir.name, "SKILL.md");
      expect(existsSync(skillPath), `${dir.name} missing SKILL.md`).toBe(true);
      const parsed = parseFrontmatter(readFileSync(skillPath, "utf8"));
      expect(parsed, `${dir.name} missing frontmatter`).not.toBeNull();
      expect(extractScalar(parsed!.fm, "name")).toBe(dir.name);
      const desc = extractScalar(parsed!.fm, "description");
      expect(desc.length, `${dir.name} empty description`).toBeGreaterThan(0);
      expect(desc.length, `${dir.name} description > 1024`).toBeLessThanOrEqual(
        1024,
      );
      expect(Buffer.byteLength(parsed!.body, "utf8")).toBeLessThanOrEqual(
        24000,
      );
    }
  });

  test("lifecycle hook scripts satisfy Antigravity camelCase stdin/stdout contracts", () => {
    const sessionStart = spawnSync(
      process.execPath,
      [resolve(".agents/scripts/hooks/session-start.mjs")],
      {
        input: JSON.stringify({
          conversationId: "conv-1",
          workspacePaths: [process.cwd()],
          cwd: process.cwd(),
          hookEventName: "SessionStart",
        }),
        encoding: "utf8",
      },
    );
    expect(sessionStart.status).toBe(0);
    const sessionJson = JSON.parse(sessionStart.stdout) as {
      injectSteps?: Array<{ systemMessage?: { systemMessage?: string } }>;
    };
    expect(
      sessionJson.injectSteps?.[0]?.systemMessage?.systemMessage,
    ).toContain("awf-enterprise-template");

    const preToolDeny = spawnSync(
      process.execPath,
      [resolve(".agents/scripts/hooks/pre-tool-safety.mjs")],
      {
        input: JSON.stringify({
          hookEventName: "PreToolUse",
          toolCall: {
            id: "t1",
            name: "run_command",
            args: { CommandLine: "git push --force origin main" },
          },
        }),
        encoding: "utf8",
      },
    );
    expect(preToolDeny.status).toBe(0);
    expect(JSON.parse(preToolDeny.stdout).decision).toBe("deny");

    const stopLoopSafe = spawnSync(
      process.execPath,
      [resolve(".agents/scripts/hooks/stop-gate.mjs")],
      {
        input: JSON.stringify({
          hookEventName: "Stop",
          continuationActive: true,
          workspacePaths: [process.cwd()],
        }),
        encoding: "utf8",
      },
    );
    expect(stopLoopSafe.status).toBe(0);
    expect(JSON.parse(stopLoopSafe.stdout).decision).toBe("allow");
  });

  test("AWF Doctor passes on repo root and fails on invalid subagent tool, missing rule frontmatter, or legacy sseUrl", () => {
    const repoCheck = spawnSync(
      process.execPath,
      [doctorScript, "--root", process.cwd()],
      { encoding: "utf8" },
    );
    expect(repoCheck.status, repoCheck.stdout).toBe(0);
    expect(repoCheck.stdout).not.toContain("FAIL");

    const badRoot = mkdtempSync(join(tmpdir(), "awf-doctor-bad-"));
    tempRoots.push(badRoot);
    mkdirSync(join(badRoot, ".awf"), { recursive: true });
    mkdirSync(join(badRoot, ".agents", "rules"), { recursive: true });
    mkdirSync(join(badRoot, ".agents", "agents"), { recursive: true });
    mkdirSync(join(badRoot, ".agents", "skills"), { recursive: true });
    cpSync(resolve(".awf/manifest.json"), join(badRoot, ".awf/manifest.json"));
    cpSync(resolve("GEMINI.md"), join(badRoot, "GEMINI.md"));
    writeFileSync(join(badRoot, "package-lock.json"), "{}\n");
    writeFileSync(
      join(badRoot, ".agents", "rules", "broken.md"),
      "# Missing frontmatter\n",
    );
    writeFileSync(
      join(badRoot, ".agents", "agents", "broken.md"),
      "---\nname: broken\ndescription: test\ntools:\n  - Bash\n---\n# Broken\n",
    );
    writeFileSync(
      join(badRoot, ".agents", "hooks.json"),
      JSON.stringify({
        broken: {
          SessionStart: [
            { type: "command", command: "node ./scripts/hooks/missing.mjs" },
          ],
        },
      }),
    );
    writeFileSync(
      join(badRoot, ".agents", "mcp_config.json"),
      JSON.stringify({ mcpServers: { bad: { sseUrl: "https://x/sse" } } }),
    );

    const badCheck = spawnSync(
      process.execPath,
      [doctorScript, "--root", badRoot],
      { encoding: "utf8" },
    );
    expect(badCheck.status).toBe(1);
    expect(badCheck.stdout).toContain("FAIL rules:");
    expect(badCheck.stdout).toContain("FAIL subagents:");
    expect(badCheck.stdout).toContain("FAIL hooks:");
    expect(badCheck.stdout).toContain("FAIL mcp-config:");
  });

  test("optional agy-fast accelerator capability is documented while template mcp_config.json and plugins.json stay clean", () => {
    const corePolicy = readFileSync(resolve(".awf/policy/core.md"), "utf8");
    expect(corePolicy).toContain("agy-fast");

    const integrationsDoc = readFileSync(
      resolve("docs/INTEGRATIONS.md"),
      "utf8",
    );
    expect(integrationsDoc).toContain("agy-fast");
    expect(integrationsDoc).toMatch(/INK-Q\/agy-fast/);
    expect(integrationsDoc).toMatch(/v\d+\.\d+\.\d+/);

    const mcpConfig = JSON.parse(
      readFileSync(resolve(".agents/mcp_config.json"), "utf8"),
    ) as { mcpServers?: Record<string, unknown> };
    expect(Object.keys(mcpConfig.mcpServers ?? {})).toHaveLength(0);

    const pluginsConfig = JSON.parse(
      readFileSync(resolve(".agents/plugins.json"), "utf8"),
    ) as { entries?: unknown[] };
    expect(pluginsConfig.entries ?? []).toHaveLength(0);
  });
});
