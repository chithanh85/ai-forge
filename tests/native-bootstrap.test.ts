import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const initScript = join(process.cwd(), "scripts", "awf", "init.mjs");
const doctorScript = join(process.cwd(), "scripts", "awf", "doctor.mjs");
const configureScript = join(process.cwd(), "scripts", "awf", "configure.mjs");

function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), "awf-native-"));
  mkdirSync(join(root, ".planning"), { recursive: true });
  mkdirSync(join(root, ".awf"), { recursive: true });
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ name: "ai-forge", version: "1.0.0" }, null, 2) + "\n",
  );
  writeFileSync(join(root, "package-lock.json"), "{}\n");
  writeFileSync(
    join(root, ".planning", "PROJECT.md"),
    "# Project Overview\n\n## Name\n\n_Your project name_\n\n## Description\n\n_One-paragraph description of what this project does._\n",
  );
  writeFileSync(
    join(root, ".planning", "STATE.md"),
    "# Project State\n\nTemplate historical state that must not leak.\n",
  );
  writeFileSync(join(root, "GEMINI.md"), "# User Gemini rule\n");
  return root;
}

function run(root: string, name: string) {
  return spawnSync(
    process.execPath,
    [initScript, "--project-name", name, "--root", root],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
}

describe("AWF native bootstrap", () => {
  it("hydrates project identity, creates manifest, and resets template state", () => {
    const root = fixture();
    const result = run(root, "acme-api");
    expect(result.status, result.stderr || result.stdout).toBe(0);

    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    expect(pkg.name).toBe("acme-api");

    const manifest = JSON.parse(
      readFileSync(join(root, ".awf", "manifest.json"), "utf8"),
    );
    expect(manifest.schema_version).toBe(2);
    expect(manifest.project.name).toBe("acme-api");
    expect(manifest.platform.target).toBe("antigravity");
    expect(manifest.platform.customization_root).toBe(".agents");
    expect(manifest.toolchain.package_manager).toBe("npm");
    expect(manifest.integrations).not.toHaveProperty("teleport");

    expect(
      readFileSync(join(root, ".planning", "PROJECT.md"), "utf8"),
    ).toContain("acme-api");
    expect(
      readFileSync(join(root, ".planning", "STATE.md"), "utf8"),
    ).not.toContain("Template historical state");
    const gemini = readFileSync(join(root, "GEMINI.md"), "utf8");
    expect(gemini).toContain("<!-- awf:managed:start -->");
    expect(gemini).toContain("# User Gemini rule");
    expect(gemini.startsWith("---")).toBe(false);
  });

  it("anchors platform launchers to the template root and detects Python portably", () => {
    const ps = readFileSync(
      join(process.cwd(), "setup-enterprise.ps1"),
      "utf8",
    );
    const sh = readFileSync(join(process.cwd(), "setup-enterprise.sh"), "utf8");

    expect(ps).toContain("Set-Location -LiteralPath $PSScriptRoot");
    expect(ps).toContain("Get-Command python");
    expect(ps).toContain("Get-Command py");
    expect(ps).toContain(
      "& $PythonExe @PythonPrefixArgs .agents/scripts/checklist.py . --core",
    );
    expect(ps).toContain("npx -y gitnexus@1.6.10 analyze --index-only");
    expect(ps).not.toContain("--skip-embeddings");
    expect(sh).toContain(
      'SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"',
    );
    expect(sh).toContain('cd "$SCRIPT_DIR"');
    expect(sh).toContain("command -v python3");
    expect(sh).toContain('"$PYTHON_BIN" .agents/scripts/checklist.py . --core');
    expect(sh).toContain("npx -y gitnexus@1.6.10 analyze --index-only");
    expect(sh).not.toContain("--skip-embeddings");
  });

  it("preserves an existing repo package manager and is idempotent", () => {
    const root = fixture();
    writeFileSync(join(root, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");

    const first = run(root, "existing-app");
    expect(first.status, first.stderr || first.stdout).toBe(0);
    const before = readFileSync(join(root, ".awf", "manifest.json"), "utf8");

    const second = run(root, "existing-app");
    expect(second.status, second.stderr || second.stdout).toBe(0);
    const after = readFileSync(join(root, ".awf", "manifest.json"), "utf8");

    expect(JSON.parse(after).toolchain.package_manager).toBe("pnpm");
    expect(after).toBe(before);
    const gemini = readFileSync(join(root, "GEMINI.md"), "utf8");
    expect(gemini.match(/<!-- awf:managed:start -->/g)).toHaveLength(1);
    expect(gemini).toContain("# User Gemini rule");

    const doctor = spawnSync(process.execPath, [doctorScript, "--root", root], {
      cwd: root,
      encoding: "utf8",
    });
    expect(doctor.status, doctor.stderr || doctor.stdout).toBe(0);
    expect(doctor.stdout).toContain("package-manager: pnpm");
  });

  it("reconciles .agents/mcp_config.json with integrations.gitnexus and detects packageManager without lockfiles", () => {
    const root = mkdtempSync(join(tmpdir(), "awf-pm-fallback-"));
    mkdirSync(join(root, ".planning"), { recursive: true });
    mkdirSync(join(root, ".awf"), { recursive: true });
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify(
        { name: "ai-forge", version: "1.0.0", packageManager: "pnpm@9.15.0" },
        null,
        2,
      ) + "\n",
    );
    writeFileSync(
      join(root, ".planning", "PROJECT.md"),
      "# Project Overview\n\n## Name\n\n_Your project name_\n",
    );
    writeFileSync(join(root, ".planning", "STATE.md"), "# State\n");
    writeFileSync(join(root, "GEMINI.md"), "# User rule\n");

    const initRes = run(root, "corepack-app");
    expect(initRes.status, initRes.stderr || initRes.stdout).toBe(0);

    const doctorRes = spawnSync(
      process.execPath,
      [doctorScript, "--root", root],
      { cwd: root, encoding: "utf8" },
    );
    expect(doctorRes.status, doctorRes.stdout).toBe(0);
    expect(doctorRes.stdout).toContain("package-manager: pnpm");

    const enableRes = spawnSync(
      process.execPath,
      [configureScript, "--root", root, "--integration", "gitnexus=true"],
      { cwd: root, encoding: "utf8" },
    );
    expect(enableRes.status, enableRes.stderr || enableRes.stdout).toBe(0);
    const enabledMcp = JSON.parse(
      readFileSync(join(root, ".agents", "mcp_config.json"), "utf8"),
    );
    expect(enabledMcp.mcpServers.gitnexus).toBeDefined();

    const disableRes = spawnSync(
      process.execPath,
      [configureScript, "--root", root, "--integration", "gitnexus=false"],
      { cwd: root, encoding: "utf8" },
    );
    expect(disableRes.status, disableRes.stderr || disableRes.stdout).toBe(0);
    const disabledMcp = JSON.parse(
      readFileSync(join(root, ".agents", "mcp_config.json"), "utf8"),
    );
    expect(disabledMcp.mcpServers.gitnexus).toBeUndefined();
  });
});
