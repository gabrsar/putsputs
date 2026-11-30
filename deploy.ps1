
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

$previousMessage = $env:PUTSPUTS_COMMIT_MESSAGE
Push-Location -LiteralPath $ProjectPath
try {
  $env:PUTSPUTS_COMMIT_MESSAGE = $Message
  & node scripts/project.cjs publish
  if ($LASTEXITCODE -ne 0) { throw 'Publication failed.' }
} finally {
  $env:PUTSPUTS_COMMIT_MESSAGE = $previousMessage
  Pop-Location
}
