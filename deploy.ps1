
param(
  [string]$ProjectPath = '',
  [string]$Message = 'Update putsputs',
  [switch]$SkipChecks
)

$ErrorActionPreference = 'Stop'

if (!$ProjectPath) {
  $ProjectPath = if (Test-Path (Join-Path $PSScriptRoot 'index.html')) {
    $PSScriptRoot
  } else {
    Join-Path $PSScriptRoot '../work/putsputs'
  }
}

$ProjectPath = (Resolve-Path -LiteralPath $ProjectPath).Path

function Run-Git {
  $previousPrompt = $env:GIT_TERMINAL_PROMPT
  $env:GIT_TERMINAL_PROMPT = '0'
  try {
    & git -c credential.interactive=never -C $ProjectPath @args
  } finally {
    $env:GIT_TERMINAL_PROMPT = $previousPrompt
  }
  if ($LASTEXITCODE -ne 0) {
    throw "Git failed: $args"
  }
}

if (!(Test-Path (Join-Path $ProjectPath 'index.html'))) {
  throw 'Select the putsputs project folder with -ProjectPath.'
}

$branch = & git -C $ProjectPath branch --show-current

if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') {
  throw 'Run deploy from the main branch.'
}

# Pre-render before staging anything; failures stop publication.
# -SkipChecks does not skip required production assets.
Write-Host 'Generating preset thumbnails.' -ForegroundColor Cyan
& (Join-Path $ProjectPath 'dev.ps1')
& node (Join-Path $ProjectPath 'scripts/render-previews.cjs')
if ($LASTEXITCODE -ne 0) { throw 'Preview generation failed. Publication stopped.' }

# Update cache keys so mobile browsers load the new scripts and styles.
foreach ($page in @('index.html', 'capture.html')) {
  $file = Join-Path $ProjectPath $page

  if (!(Test-Path $file)) {
    continue
  }

  $html = [IO.File]::ReadAllText($file)

  $html = [regex]::Replace(
    $html,
    '((?:src|href)=")([^"?]+\.(?:js|css))(?:\?[^" ]*)?"',
    {
      param($match)

      if ($match.Groups[2].Value -match '^(https?:|//)') {
        return $match.Value
      }

      $asset = Join-Path $ProjectPath $match.Groups[2].Value

      if (!(Test-Path -LiteralPath $asset -PathType Leaf)) {
        return $match.Value
      }

      $hash = (Get-FileHash -LiteralPath $asset -Algorithm SHA256).Hash.Substring(0,12).ToLowerInvariant()

      return $match.Groups[1].Value + $match.Groups[2].Value + '?v=' + $hash + '"'
    }
  )

  [IO.File]::WriteAllText($file, $html, [Text.UTF8Encoding]::new($false))
}

# Commit and push
Run-Git add --all

& git -C $ProjectPath diff --cached --quiet

if ($LASTEXITCODE -eq 1) {
  Run-Git commit -m $Message
} elseif ($LASTEXITCODE -ne 0) {
  throw 'Could not inspect staged changes.'
}

Run-Git push origin main

Write-Host 'Sent to GitHub. Pages publishes automatically:' -ForegroundColor Green
Write-Host 'https://putsputs.com/'
Write-Host 'Build status: https://github.com/gabrsar/putsputs/actions'
