#!/usr/bin/env pwsh
# Installs public-safe AWF rules and standalone skills to user-global Antigravity & Codex directories.
# Does NOT run automatically during project bootstrap; run manually when setting up a new machine.

[CmdletBinding()]
param(
    [string[]]$Rules = @("coding-principles.md", "rationalization-prevention.md"),
    [string[]]$Skills = @("clean-code", "vbs-scan-security", "ba-zone-user-story-ac-writer", "use-case-writer"),
    [switch]$DryRun,
    [switch]$Force
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$GeminiRulesDir = Join-Path $HOME ".gemini\config\rules"
$GeminiSkillsDir = Join-Path $HOME ".gemini\config\skills"
$SharedSkillsDir = Join-Path $HOME ".agents\skills"

foreach ($dir in @($GeminiRulesDir, $GeminiSkillsDir, $SharedSkillsDir)) {
    if (-not (Test-Path $dir)) {
        if ($DryRun) { Write-Host "[DryRun] Create directory $dir" }
        else { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    }
}

foreach ($rule in $Rules) {
    $src = Join-Path $RepoRoot ".agents\rules\$rule"
    $dst = Join-Path $GeminiRulesDir $rule
    if (-not (Test-Path $src)) { throw "Missing source rule: $src" }
    if ($DryRun) { Write-Host "[DryRun] Copy rule $src -> $dst" }
    else {
        Copy-Item -LiteralPath $src -Destination $dst -Force
        Write-Host "Installed rule: $dst" -ForegroundColor Green
    }
}

foreach ($skill in $Skills) {
    $src = Join-Path $RepoRoot ".agents\skills\$skill"
    $dst = Join-Path $GeminiSkillsDir $skill
    $junction = Join-Path $SharedSkillsDir $skill
    if (-not (Test-Path $src)) { throw "Missing source skill: $src" }

    if ($DryRun) {
        Write-Host "[DryRun] Sync skill $src -> $dst"
        Write-Host "[DryRun] Ensure junction $junction -> $dst"
        continue
    }

    if (Test-Path $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
    Copy-Item -LiteralPath $src -Destination $dst -Recurse -Force
    Write-Host "Installed skill: $dst" -ForegroundColor Green

    if (Test-Path $junction) {
        $item = Get-Item -LiteralPath $junction -Force
        if ($item.LinkType -eq "Junction") {
            [System.IO.Directory]::Delete($junction)
        } elseif ($Force) {
            Remove-Item -LiteralPath $junction -Recurse -Force
        } else {
            Write-Warning "Skipping junction $junction (existing non-junction directory; pass -Force to replace)"
            continue
        }
    }
    New-Item -ItemType Junction -Path $junction -Target $dst | Out-Null
    Write-Host "Linked junction: $junction -> $dst" -ForegroundColor Cyan
}

